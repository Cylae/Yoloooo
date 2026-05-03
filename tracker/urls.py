from django.urls import path
from tracker.views import announce, scrape

urlpatterns = [
    path('<uuid:passkey>/announce', announce, name='announce'),
    path('<uuid:passkey>/scrape', scrape, name='scrape'),
]
