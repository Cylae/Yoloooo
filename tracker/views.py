from django.http import HttpResponse, HttpResponseBadRequest
from django.views.decorators.http import require_GET
from tracker.models import User, Torrent, Peer
import bencode
import urllib.parse
import re

ALLOWED_CLIENTS = re.compile(r'^-qB|-TR|-UT')

def error_response(msg):
    return HttpResponse(bencode.bencode({'failure reason': msg}), content_type='text/plain')

@require_GET
def announce(request, passkey):
    try:
        user = User.objects.get(passkey=passkey)
    except User.DoesNotExist:
        return error_response('Invalid passkey')

    info_hash = request.GET.get('info_hash')
    if not info_hash:
        return error_response('Missing info_hash')

    # decode info hash from url encoding
    info_hash_hex = urllib.parse.unquote_to_bytes(info_hash).hex()

    peer_id = request.GET.get('peer_id')
    if not peer_id:
        return error_response('Missing peer_id')

    # Check if client is approved
    if not ALLOWED_CLIENTS.match(urllib.parse.unquote(peer_id)):
        return error_response('Unapproved client')

    port = request.GET.get('port')
    uploaded = request.GET.get('uploaded')
    downloaded = request.GET.get('downloaded')
    left = request.GET.get('left')
    event = request.GET.get('event', '')

    try:
        torrent = Torrent.objects.get(info_hash=info_hash_hex)
    except Torrent.DoesNotExist:
        return error_response('Torrent not registered')

    ip = None # strict minimal-to-zero IP-logging policy

    peer, created = Peer.objects.get_or_create(
        torrent=torrent,
        user=user,
        peer_id=peer_id,
        defaults={'ip': ip, 'port': port}
    )

    if not created:
        diff_up = int(uploaded) - peer.uploaded
        diff_down = int(downloaded) - peer.downloaded
        if diff_up > 0:
            user.uploaded += diff_up
        if diff_down > 0:
            user.downloaded += diff_down
        user.save()

    peer.uploaded = int(uploaded)
    peer.downloaded = int(downloaded)
    peer.left = int(left)
    peer.is_seeder = int(left) == 0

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

    info_hash = request.GET.get('info_hash')
    files = {}

    if info_hash:
        info_hash_hex = urllib.parse.unquote_to_bytes(info_hash).hex()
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
