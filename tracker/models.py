import uuid
from django.db import models
from django.contrib.auth.models import AbstractUser
from django_cryptography.fields import encrypt

class User(AbstractUser):
    USER_CLASSES = (
        ('USER', 'User'),
        ('POWER', 'Power User'),
        ('MOD', 'Moderator'),
        ('ADMIN', 'Administrator'),
    )
    passkey = models.UUIDField(default=uuid.uuid4, unique=True, db_index=True)
    uploaded = models.BigIntegerField(default=0)
    downloaded = models.BigIntegerField(default=0)
    seedbonus = models.DecimalField(max_digits=10, decimal_places=2, default=0.0)
    user_class = models.CharField(max_length=10, choices=USER_CLASSES, default='USER')

    @property
    def ratio(self):
        if self.downloaded == 0:
            return float('inf')
        return self.uploaded / self.downloaded

    def revoke_passkey(self):
        self.passkey = uuid.uuid4()
        self.save()

class Torrent(models.Model):
    info_hash = models.CharField(max_length=40, unique=True)
    name = models.CharField(max_length=255)
    description = models.TextField()
    uploader = models.ForeignKey(User, on_delete=models.CASCADE, related_name='torrents')
    created_at = models.DateTimeField(auto_now_add=True)
    size = models.BigIntegerField()
    seeders = models.IntegerField(default=0)
    leechers = models.IntegerField(default=0)

    def __str__(self):
        return self.name

class Peer(models.Model):
    torrent = models.ForeignKey(Torrent, on_delete=models.CASCADE, related_name='peers')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='peers')
    peer_id = models.CharField(max_length=40)
    ip = encrypt(models.GenericIPAddressField(null=True, blank=True))
    port = models.IntegerField()
    uploaded = models.BigIntegerField(default=0)
    downloaded = models.BigIntegerField(default=0)
    left = models.BigIntegerField(default=0)
    last_action = models.DateTimeField(auto_now=True, db_index=True)
    is_seeder = models.BooleanField(default=False, db_index=True)

    class Meta:
        unique_together = ('torrent', 'user', 'peer_id')
