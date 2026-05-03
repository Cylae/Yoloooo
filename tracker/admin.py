from django.contrib import admin
from tracker.models import User, Torrent, Peer

class RoleBasedAdmin(admin.ModelAdmin):
    def get_queryset(self, request):
        qs = super().get_queryset(request)
        if request.user.is_superuser or request.user.user_class == 'ADMIN':
            return qs
        if request.user.user_class == 'MOD':
            return qs
        return qs.none()

    def has_change_permission(self, request, obj=None):
        if request.user.is_superuser or request.user.user_class == 'ADMIN':
            return True
        if request.user.user_class == 'MOD':
            return True
        return False

    def has_delete_permission(self, request, obj=None):
        if request.user.is_superuser or request.user.user_class == 'ADMIN':
            return True
        return False

class UserAdmin(RoleBasedAdmin):
    list_display = ('username', 'email', 'user_class', 'uploaded', 'downloaded', 'ratio')

class TorrentAdmin(RoleBasedAdmin):
    list_display = ('name', 'uploader', 'size', 'seeders', 'leechers')

class PeerAdmin(RoleBasedAdmin):
    list_display = ('torrent', 'user', 'ip', 'port', 'is_seeder')

admin.site.register(User, UserAdmin)
admin.site.register(Torrent, TorrentAdmin)
admin.site.register(Peer, PeerAdmin)
