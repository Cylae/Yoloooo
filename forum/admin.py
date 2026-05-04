from django.contrib import admin
from forum.models import Category, Topic, Post, ChatMessage
from tracker.admin import RoleBasedAdmin

class CategoryAdmin(RoleBasedAdmin):
    list_display = ('name', 'description')

class TopicAdmin(RoleBasedAdmin):
    list_display = ('title', 'category', 'creator', 'created_at')

class PostAdmin(RoleBasedAdmin):
    list_display = ('topic', 'author', 'created_at')

class ChatMessageAdmin(RoleBasedAdmin):
    list_display = ('author', 'created_at')

admin.site.register(Category, CategoryAdmin)
admin.site.register(Topic, TopicAdmin)
admin.site.register(Post, PostAdmin)
admin.site.register(ChatMessage, ChatMessageAdmin)
