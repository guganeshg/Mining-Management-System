from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),

    # Authentication
    path('api/auth/', include('userauth.urls')),

    # Other modules
    path('api/', include('workers.urls')),
    path('api/', include('equipment.urls')),
    path('api/', include('operations.urls')),
    path('api/production/', include('production.urls')),
    path('api/safety/', include('safety.urls')),
]