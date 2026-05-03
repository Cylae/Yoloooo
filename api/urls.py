from django.urls import path, include
from rest_framework.routers import DefaultRouter
from api.views import UserViewSet, TorrentViewSet

router = DefaultRouter()
router.register(r'users', UserViewSet)
router.register(r'torrents', TorrentViewSet)

urlpatterns = [
    path('', include(router.urls)),
]
