from django.urls import path
from forum.views import category_list, topic_list, post_list

urlpatterns = [
    path('categories/', category_list, name='category_list'),
    path('categories/<int:category_id>/topics/', topic_list, name='topic_list'),
    path('topics/<int:topic_id>/posts/', post_list, name='post_list'),
]
