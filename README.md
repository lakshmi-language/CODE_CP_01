# ShopEasy — Simple E-commerce Store (Django)

A basic e-commerce site built with **Django** (backend), **HTML/CSS/JavaScript** (frontend),
and **SQLite** (database). Includes product listings, a product detail page, a
session-based shopping cart, order processing, and user registration/login.

## Features

- Product listing page with search
- Product detail page
- Shopping cart (add / update quantity / remove) — stored in the session
- Checkout with shipping details form
- Order processing: validates stock, creates the order, decrements stock,
  clears the cart (all in one DB transaction)
- Order history for logged-in users
- User registration and login/logout (Django's built-in auth)
- Admin panel for managing products and orders

## Project structure

```
ecommerce_store/
├── manage.py
├── requirements.txt
├── ecommerce/           # project settings, root urls
├── store/                # the app: models, views, templates, static files
│   ├── models.py         # Product, Order, OrderItem
│   ├── cart.py            # session-based cart logic
│   ├── views.py
│   ├── urls.py
│   ├── forms.py           # registration + checkout forms
│   ├── admin.py
│   ├── templates/
│   └── static/store/{css,js}/
└── db.sqlite3             # created after migrations
```

## Setup

1. Create a virtual environment and install dependencies:

   ```bash
   python -m venv venv
   source venv/bin/activate      # on Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. Run migrations to create the database tables:

   ```bash
   python manage.py makemigrations
   python manage.py migrate
   ```

3. Create an admin user (optional, for the /admin panel):

   ```bash
   python manage.py createsuperuser
   ```

4. (Optional) Seed some sample products:

   ```bash
   python manage.py seed_products
   ```

5. Run the development server:

   ```bash
   python manage.py runserver
   ```

6. Visit the site:

   - Store: http://127.0.0.1:8000/
   - Admin: http://127.0.0.1:8000/admin/
   - Register: http://127.0.0.1:8000/register/
   - Login: http://127.0.0.1:8000/accounts/login/

## Notes

- The cart is session-based, so it works for anonymous browsing, but
  checkout requires login (redirects to the login page automatically).
- Uploading product images requires `Pillow` (already in requirements.txt).
  Add products (with images) via the Django admin panel.
- `DEBUG = True` and `SECRET_KEY` in `ecommerce/settings.py` are fine for
  local development only — change both before deploying anywhere public.
