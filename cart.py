"""
A simple session-based shopping cart.
The cart is stored in the user's session as: {"<product_id>": quantity, ...}
This avoids needing a database table for carts and works for both
anonymous and logged-in users.
"""

from decimal import Decimal

from .models import Product

CART_SESSION_KEY = "cart"


class Cart:
    def __init__(self, request):
        self.session = request.session
        cart = self.session.get(CART_SESSION_KEY)
        if cart is None:
            cart = self.session[CART_SESSION_KEY] = {}
        self.cart = cart

    def add(self, product, quantity=1, update_quantity=False):
        product_id = str(product.id)
        if product_id not in self.cart:
            self.cart[product_id] = 0
        if update_quantity:
            self.cart[product_id] = quantity
        else:
            self.cart[product_id] += quantity
        # never let quantity exceed available stock
        if self.cart[product_id] > product.stock:
            self.cart[product_id] = product.stock
        if self.cart[product_id] <= 0:
            self.remove(product)
        self.save()

    def remove(self, product):
        product_id = str(product.id)
        if product_id in self.cart:
            del self.cart[product_id]
            self.save()

    def save(self):
        self.session.modified = True

    def clear(self):
        self.session[CART_SESSION_KEY] = {}
        self.save()

    def __iter__(self):
        product_ids = self.cart.keys()
        products = Product.objects.filter(id__in=product_ids)
        products_map = {str(p.id): p for p in products}
        for product_id, quantity in self.cart.items():
            product = products_map.get(product_id)
            if not product:
                continue
            yield {
                "product": product,
                "quantity": quantity,
                "subtotal": product.price * quantity,
            }

    def __len__(self):
        return sum(self.cart.values())

    def get_total_price(self):
        product_ids = self.cart.keys()
        products = Product.objects.filter(id__in=product_ids)
        products_map = {str(p.id): p for p in products}
        total = Decimal("0.00")
        for product_id, quantity in self.cart.items():
            product = products_map.get(product_id)
            if product:
                total += product.price * quantity
        return total
