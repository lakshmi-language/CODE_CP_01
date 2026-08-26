// Small client-side niceties for the store.

document.addEventListener("DOMContentLoaded", function () {
    // Confirm before removing an item from the cart.
    document.querySelectorAll(".btn-small.danger").forEach(function (button) {
        button.addEventListener("click", function (event) {
            const confirmed = confirm("Remove this item from your cart?");
            if (!confirmed) {
                event.preventDefault();
            }
        });
    });

    // Prevent quantity inputs from going below 1 or above available stock.
    document.querySelectorAll('input[type="number"]').forEach(function (input) {
        input.addEventListener("change", function () {
            const min = parseInt(input.min || "1", 10);
            const max = input.max ? parseInt(input.max, 10) : Infinity;
            let value = parseInt(input.value || "1", 10);
            if (isNaN(value) || value < min) value = min;
            if (value > max) value = max;
            input.value = value;
        });
    });
});
