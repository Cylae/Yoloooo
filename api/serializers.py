from rest_framework import serializers
from tracker.models import User, Torrent

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'ratio', 'seedbonus', 'user_class']

class TorrentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Torrent
        fields = ['id', 'info_hash', 'name', 'description', 'uploader', 'created_at', 'size', 'seeders', 'leechers']
