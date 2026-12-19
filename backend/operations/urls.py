from rest_framework.routers import DefaultRouter
from .views import OperationViewSet

router = DefaultRouter()
router.register('operations', OperationViewSet)

urlpatterns = router.urls