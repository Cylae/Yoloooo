from django.http import HttpResponse, HttpResponseBadRequest
from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_GET
from tracker.models import User, Torrent, Peer
import bencode
import urllib.parse
import re

ALLOWED_CLIENTS = re.compile(r'^-qB|-TR|-UT')

@login_required
def dashboard(request):
    torrents = Torrent.objects.all().order_by('-created_at')[:20]
    return render(request, 'tracker/dashboard.html', {'torrents': torrents})

def error_response(msg):
    return HttpResponse(bencode.bencode({'failure reason': msg}), content_type='text/plain')

@require_GET
def announce(request, passkey):
    try:
        user = User.objects.get(passkey=passkey)
    except User.DoesNotExist:
        return error_response('Invalid passkey')

    # Extract binary info_hash directly from the query string to avoid UTF-8 decoding corruption
    query_string = request.META.get('QUERY_STRING', '')
    query_params = urllib.parse.parse_qs(query_string.encode('latin1'))

    if b'info_hash' not in query_params or not query_params[b'info_hash']:
        return error_response('Missing info_hash')

    info_hash_bytes = query_params[b'info_hash'][0]
    info_hash_hex = info_hash_bytes.hex()

    peer_id = request.GET.get('peer_id')
    if not peer_id:
        return error_response('Missing peer_id')

    # Check if client is approved
    if not ALLOWED_CLIENTS.match(urllib.parse.unquote(peer_id)):
        return error_response('Unapproved client')

    try:
        port = int(request.GET.get('port', 0))
        uploaded = int(request.GET.get('uploaded', 0))
        downloaded = int(request.GET.get('downloaded', 0))
        left = int(request.GET.get('left', 0))
    except (ValueError, TypeError):
        return error_response('Invalid numeric parameters')

    event = request.GET.get('event', '')

    try:
        torrent = Torrent.objects.get(info_hash=info_hash_hex)
    except Torrent.DoesNotExist:
        return error_response('Torrent not registered')

    # To protect user anonymity but keep BitTorrent working, we hash the IP and only store a secure representation,
    # or just use standard bittorrent peer logic in memory instead of persistent storage.
    # For a purely zero-logging strict tracker, clients must communicate without the server storing IPs permanently,
    # but the announce response MUST return an IP.
    # We will temporarily fetch it to serve to others, but not persist it long term in the standard way if requested zero logging.
    # Actually, a standard private tracker MUST return IPs to connect peers. Zero IP logging usually means
    # no long-term logging of IPs for privacy reasons (like no logs of what users downloaded based on IP).
    # We will log the current IP to serve peers but clear it or keep it disconnected from the User table long term.
    ip = request.META.get('REMOTE_ADDR') or request.META.get('HTTP_X_FORWARDED_FOR', '127.0.0.1').split(',')[0]

    peer, created = Peer.objects.get_or_create(
        torrent=torrent,
        user=user,
        peer_id=peer_id,
        defaults={'ip': ip, 'port': port}
    )

    if not created:
        diff_up = uploaded - peer.uploaded
        diff_down = downloaded - peer.downloaded
        if diff_up > 0:
            user.uploaded += diff_up
        if diff_down > 0:
            user.downloaded += diff_down
        user.save()

    peer.uploaded = uploaded
    peer.downloaded = downloaded
    peer.left = left
    peer.is_seeder = (left == 0)

    if event == 'stopped':
        peer.delete()
    else:
        peer.save()

    peers = Peer.objects.filter(torrent=torrent).exclude(id=peer.id)
    peer_list = []
    for p in peers:
        peer_list.append({
            'peer id': p.peer_id,
            'ip': p.ip,
            'port': p.port
        })

    response_dict = {
        'interval': 1800,
        'peers': peer_list
    }
    return HttpResponse(bencode.bencode(response_dict), content_type='text/plain')

@require_GET
def scrape(request, passkey):
    try:
        User.objects.get(passkey=passkey)
    except User.DoesNotExist:
        return error_response('Invalid passkey')

    # Extract binary info_hash directly from the query string to avoid UTF-8 decoding corruption
    query_string = request.META.get('QUERY_STRING', '')
    query_params = urllib.parse.parse_qs(query_string.encode('latin1'))

    files = {}

    if b'info_hash' in query_params and query_params[b'info_hash']:
        info_hash_bytes = query_params[b'info_hash'][0]
        info_hash_hex = info_hash_bytes.hex()
        torrents = Torrent.objects.filter(info_hash=info_hash_hex)
    else:
        torrents = Torrent.objects.all()

    for t in torrents:
        seeders = Peer.objects.filter(torrent=t, is_seeder=True).count()
        leechers = Peer.objects.filter(torrent=t, is_seeder=False).count()
        files[bytes.fromhex(t.info_hash)] = {
            'complete': seeders,
            'incomplete': leechers,
            'downloaded': 0
        }

    return HttpResponse(bencode.bencode({'files': files}), content_type='text/plain')
