from rest_framework import viewsets, permissions
from tracker.models import User, Torrent
from api.serializers import UserSerializer, TorrentSerializer

class UserViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAdminUser]

class TorrentViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Torrent.objects.all()
    serializer_class = TorrentSerializer
