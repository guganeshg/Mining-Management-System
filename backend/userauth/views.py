import json

from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST
from django.views.decorators.csrf import ensure_csrf_cookie
from django.middleware.csrf import get_token
from django.contrib.auth import authenticate, login, logout


@require_GET
@ensure_csrf_cookie
def csrf_token(request):
    return JsonResponse({'csrfToken': get_token(request)})


@require_POST
def login_view(request):
    try:
        data = json.loads(request.body)
        username = data.get('username', '').strip()
        password = data.get('password', '')
    except (json.JSONDecodeError, AttributeError):
        return JsonResponse({'error': 'Invalid request.'}, status=400)

    user = authenticate(request, username=username, password=password)

    if user is None:
        return JsonResponse({'error': 'Invalid username or password.'}, status=401)

    login(request, user)

    return JsonResponse({
        'message': 'Login successful.',
        'user': {
            'username': user.username,
            'full_name': user.get_full_name() or user.username,
            'is_staff': user.is_staff,
        }
    })


@require_POST
def logout_view(request):
    logout(request)
    return JsonResponse({'message': 'Logged out successfully.'})


@require_GET
def current_user(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Not authenticated.'}, status=401)

    return JsonResponse({
        'username': request.user.username,
        'full_name': request.user.get_full_name() or request.user.username,
        'is_staff': request.user.is_staff,
    })