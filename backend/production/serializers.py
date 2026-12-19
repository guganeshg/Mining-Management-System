from rest_framework import serializers
from .models import Production
from operations.models import Operation


class ProductionSerializer(serializers.ModelSerializer):

    operation_id = serializers.SlugRelatedField(
        source='operation',
        slug_field='operation_id',
        queryset=Operation.objects.all()
    )

    mining_location = serializers.CharField(
        source='operation.mining_location',
        read_only=True
    )

    mineral_type = serializers.CharField(
        source='mineral_name'
    )

    class Meta:
        model = Production
        fields = [
            'id',
            'production_id',
            'operation_id',
            'mining_location',
            'mineral_type',
            'quantity',
            'unit',
            'production_date',
            'status',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'mining_location',
            'created_at',
            'updated_at'
        ]