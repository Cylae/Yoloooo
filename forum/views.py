from django.http import JsonResponse
from django.views.decorators.http import require_GET
from forum.models import Category, Topic, Post

@require_GET
def category_list(request):
    categories = Category.objects.all()
    data = [{'id': c.id, 'name': c.name, 'description': c.description} for c in categories]
    return JsonResponse({'categories': data})

@require_GET
def topic_list(request, category_id):
    topics = Topic.objects.filter(category_id=category_id)
    data = [{'id': t.id, 'title': t.title, 'creator': t.creator.username, 'created_at': t.created_at} for t in topics]
    return JsonResponse({'topics': data})

@require_GET
def post_list(request, topic_id):
    posts = Post.objects.filter(topic_id=topic_id)
    data = [{'id': p.id, 'author': p.author.username, 'content': p.content, 'created_at': p.created_at} for p in posts]
    return JsonResponse({'posts': data})
