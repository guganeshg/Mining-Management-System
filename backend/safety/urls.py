
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import SafetyRecordViewSet

router = DefaultRouter()
router.register(r'', SafetyRecordViewSet, basename='safety')

urlpatterns = router.urls
