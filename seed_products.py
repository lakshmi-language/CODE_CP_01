from django.core.management.base import BaseCommand

from store.models import Product

SAMPLE_PRODUCTS = [
    {"name": "Wireless Headphones", "description": "Over-ear Bluetooth headphones with noise cancellation.", "price": 59.99, "stock": 25},
    {"name": "Mechanical Keyboard", "description": "RGB backlit mechanical keyboard with blue switches.", "price": 79.99, "stock": 15},
    {"name": "Smart Watch", "description": "Fitness tracking smart watch with heart-rate monitor.", "price": 129.99, "stock": 10},
    {"name": "Backpack", "description": "Water-resistant laptop backpack, 25L capacity.", "price": 39.99, "stock": 30},
    {"name": "Portable Charger", "description": "10000mAh USB-C fast-charging power bank.", "price": 24.99, "stock": 50},
    {"name": "Desk Lamp", "description": "LED desk lamp with adjustable brightness and color temperature.", "price": 19.99, "stock": 0},
]


class Command(BaseCommand):
    help = "Seed the database with sample products"

    def handle(self, *args, **options):
        created_count = 0
        for data in SAMPLE_PRODUCTS:
            _, created = Product.objects.get_or_create(name=data["name"], defaults=data)
            if created:
                created_count += 1
        self.stdout.write(self.style.SUCCESS(f"Seeded {created_count} new products."))
