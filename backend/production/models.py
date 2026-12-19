
from django.db import models
from operations.models import Operation


class Production(models.Model):

    production_id = models.CharField(max_length=20, unique=True)

    operation = models.ForeignKey(
        Operation,
        on_delete=models.PROTECT,
        related_name='production_records'
    )

    mineral_name = models.CharField(max_length=100)

    quantity = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    unit = models.CharField(
        max_length=30,
        default='Metric Tons'
    )

    production_date = models.DateField()

    status = models.CharField(
        max_length=30,
        choices=[
            ('Pending', 'Pending'),
            ('Recorded', 'Recorded'),
            ('Verified', 'Verified'),
        ],
        default='Recorded'
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.production_id
