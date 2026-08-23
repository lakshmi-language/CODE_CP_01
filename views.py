from django.contrib import messages
from django.contrib.auth import login
from django.contrib.auth.decorators import login_required
from django.db import transaction
from django.shortcuts import get_object_or_404, redirect, render

from .cart import Cart
from .forms import CheckoutForm, RegisterForm
from .models import Order, OrderItem, Product


def product_list(request):
    products = Product.objects.all()
    query = request.GET.get("q")
    if query:
        products = products.filter(name__icontains=query)
    return render(request, "store/product_list.html", {"products": products, "query": query or ""})


def product_detail(request, pk):
    product = get_object_or_404(Product, pk=pk)
    return render(request, "store/product_detail.html", {"product": product})


def cart_add(request, pk):
    product = get_object_or_404(Product, pk=pk)
    cart = Cart(request)
    quantity = int(request.POST.get("quantity", 1))
    if product.stock <= 0:
        messages.error(request, f"{product.name} is out of stock.")
    else:
        cart.add(product=product, quantity=quantity)
        messages.success(request, f"Added {product.name} to your cart.")
    return redirect("cart_detail")


def cart_remove(request, pk):
    product = get_object_or_404(Product, pk=pk)
    cart = Cart(request)
    cart.remove(product)
    messages.info(request, f"Removed {product.name} from your cart.")
    return redirect("cart_detail")


def cart_update(request, pk):
    product = get_object_or_404(Product, pk=pk)
    cart = Cart(request)
    quantity = int(request.POST.get("quantity", 1))
    cart.add(product=product, quantity=quantity, update_quantity=True)
    return redirect("cart_detail")


def cart_detail(request):
    cart = Cart(request)
    return render(request, "store/cart.html", {"cart": cart})


@login_required
def checkout(request):
    cart = Cart(request)
    if len(cart) == 0:
        messages.warning(request, "Your cart is empty.")
        return redirect("product_list")

    if request.method == "POST":
        form = CheckoutForm(request.POST)
        if form.is_valid():
            # Order processing: validate stock, create Order + OrderItems,
            # decrement stock, then clear the cart — all inside one
            # transaction so a failure midway doesn't leave bad data.
            with transaction.atomic():
                for item in cart:
                    if item["quantity"] > item["product"].stock:
                        messages.error(
                            request,
                            f"Not enough stock for {item['product'].name}.",
                        )
                        return redirect("cart_detail")

                order = form.save(commit=False)
                order.user = request.user
                order.save()

                for item in cart:
                    product = item["product"]
                    OrderItem.objects.create(
                        order=order,
                        product=product,
                        price=product.price,
                        quantity=item["quantity"],
                    )
                    product.stock -= item["quantity"]
                    product.save()

                cart.clear()

            messages.success(request, "Your order was placed successfully!")
            return redirect("order_success", order_id=order.id)
    else:
        form = CheckoutForm()

    return render(request, "store/checkout.html", {"cart": cart, "form": form})


@login_required
def order_success(request, order_id):
    order = get_object_or_404(Order, id=order_id, user=request.user)
    return render(request, "store/order_success.html", {"order": order})


@login_required
def order_history(request):
    orders = Order.objects.filter(user=request.user)
    return render(request, "store/order_history.html", {"orders": orders})


def register(request):
    if request.method == "POST":
        form = RegisterForm(request.POST)
        if form.is_valid():
            user = form.save()
            login(request, user)
            messages.success(request, "Account created! You're now logged in.")
            return redirect("product_list")
    else:
        form = RegisterForm()
    return render(request, "registration/register.html", {"form": form})
