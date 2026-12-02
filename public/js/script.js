const CART_KEY = "blinkit_cart";
const FALLBACK_IMG = "https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=60";

function escapeHtml(str) {
    return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function loadCart() {
    try {
        const parsed = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

window.userCart = loadCart();

function isLoggedIn() {
    return document.querySelector('a[href="/logout"]') !== null;
}

function showToast(message, type = "success") {
    let box = document.getElementById("toast-container");
    if (!box) {
        box = document.createElement("div");
        box.id = "toast-container";
        document.body.appendChild(box);
    }
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${type === "success" ? "✓" : "⚠️"}</span> <span>${escapeHtml(message)}</span>`;
    box.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
}

function showModal(title, bodyHtml, footerHtml) {
    let modal = document.getElementById("blinkitModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "blinkitModal";
        modal.className = "modal-backdrop";
        modal.innerHTML = `
            <div class="modal-box" role="dialog" aria-modal="true">
                <div class="modal-header">
                    <h3 id="blinkitModalTitle" style="font-weight:800;"></h3>
                    <button type="button" class="btn-add" data-modal-close style="padding:0.25rem 0.6rem;">✕</button>
                </div>
                <div id="blinkitModalBody" class="modal-body"></div>
                <div id="blinkitModalFooter" class="modal-footer"></div>
            </div>`;
        document.body.appendChild(modal);
    }
    document.getElementById("blinkitModalTitle").textContent = title;
    document.getElementById("blinkitModalBody").innerHTML = bodyHtml;
    document.getElementById("blinkitModalFooter").innerHTML = footerHtml;
    modal.classList.add("open");
}

function closeModal() {
    document.getElementById("blinkitModal")?.classList.remove("open");
}

function confirmDialog(title, message, onConfirm) {
    showModal(
        title,
        `<p style="color:var(--text-muted);">${escapeHtml(message)}</p>`,
        `<button type="button" class="btn-add" data-modal-close>Cancel</button>
         <button type="button" id="blinkitConfirmBtn" class="btn-primary" style="width:auto; padding:0.45rem 1rem; background:#ef4444;">Confirm</button>`
    );
    document.getElementById("blinkitConfirmBtn").onclick = () => {
        closeModal();
        onConfirm();
    };
}

function getCartCount() {
    return window.userCart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

function syncCartUI() {
    const count = getCartCount();
    document.querySelectorAll(".cart-badge").forEach((b) => (b.textContent = `${count} items`));

    document.querySelectorAll(".product-cart-action").forEach((box) => {
        const id = box.dataset.productId;
        const stock = Number(box.dataset.stock) || 0;
        const available = box.dataset.available !== "false";
        if (!id) return;

        if (!available || stock <= 0) {
            box.innerHTML = `<span style="color:#ef4444; font-size:0.8rem; font-weight:700;">Out of Stock</span>`;
            return;
        }

        const item = window.userCart.find((i) => i.productId === id);
        const qty = item ? Number(item.quantity) : 0;
        if (qty > 0) {
            box.innerHTML = `
                <div class="qty-control card-qty-control">
                    <button type="button" class="qty-btn" data-qty-dec="${escapeHtml(id)}">-</button>
                    <span class="qty-number">${qty}</span>
                    <button type="button" class="qty-btn" data-qty-inc="${escapeHtml(id)}" data-stock="${stock}" ${qty >= stock ? "disabled" : ""}>+</button>
                </div>`;
        } else {
            box.innerHTML = `<button type="button" class="btn-add" data-add-cart="${escapeHtml(id)}">ADD</button>`;
        }
    });

    if (document.getElementById("cart-page-container")) renderCartPage();
    if (document.getElementById("checkout-page-container")) renderCheckoutPage();
}

function handleAddToCart(productId) {
    if (!isLoggedIn()) {
        showToast("Please log in to add items to your cart.", "error");
        setTimeout(() => (window.location.href = "/login"), 1000);
        return;
    }

    const box = document.querySelector(`.product-cart-action[data-product-id="${productId}"]`);
    const stock = Number(box?.dataset.stock) || 100;
    const existing = window.userCart.find((i) => i.productId === productId);

    if (existing) {
        if (existing.quantity >= stock) return showToast(`Only ${stock} units available in stock.`, "error");
        existing.quantity += 1;
    } else {
        window.userCart.push({
            productId,
            name: box?.dataset.productName || "Grocery Item",
            price: Number(box?.dataset.productPrice) || 0,
            image: box?.dataset.productImage || FALLBACK_IMG,
            unit: box?.dataset.productUnit || "1 unit",
            stock,
            quantity: 1
        });
    }

    saveCart(window.userCart);
    syncCartUI();
    showToast("Added to cart! 🛒");
}

function changeQty(productId, delta, stockOverride) {
    const idx = window.userCart.findIndex((i) => i.productId === productId);
    if (idx === -1) return;

    const item = window.userCart[idx];
    const maxStock = Number(stockOverride) || Number(item.stock) || 100;
    const nextQty = item.quantity + delta;

    if (nextQty > maxStock) return showToast(`Only ${maxStock} units available in stock.`, "error");
    if (nextQty <= 0) window.userCart.splice(idx, 1);
    else item.quantity = nextQty;

    saveCart(window.userCart);
    syncCartUI();
}

function removeCartItem(productId) {
    window.userCart = window.userCart.filter((i) => i.productId !== productId);
    saveCart(window.userCart);
    syncCartUI();
    showToast("Item removed from cart.");
}

function clearCart() {
    confirmDialog("Clear Cart", "Remove all items from your cart?", () => {
        window.userCart = [];
        localStorage.removeItem(CART_KEY);
        syncCartUI();
        showToast("Cart cleared.");
    });
}

function renderCartPage() {
    const container = document.getElementById("cart-page-container");
    if (!container) return;

    const cart = window.userCart;
    if (!cart.length) {
        container.innerHTML = `
            <div style="background:#fff; border:1px solid var(--border-color); border-radius:var(--border-radius-lg); padding:4rem 2rem; text-align:center; max-width:550px; margin:3rem auto;">
                <div style="font-size:4rem; margin-bottom:1rem;">🛒</div>
                <h2 style="font-size:1.5rem; font-weight:800; margin-bottom:0.5rem;">Your Cart is Empty</h2>
                <p style="color:var(--text-muted); margin-bottom:2rem;">Looks like you haven't added any groceries yet.</p>
                <a href="/products" class="btn-primary" style="width:auto; padding:0.85rem 2rem;">Explore Products</a>
            </div>`;
        return;
    }

    const itemsTotal = cart.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0);
    const grandTotal = itemsTotal + 2;

    const rows = cart.map((item) => `
        <div class="cart-item">
            <div class="cart-item-info">
                <img src="${escapeHtml(item.image || FALLBACK_IMG)}" alt="${escapeHtml(item.name)}" class="cart-item-img">
                <div>
                    <div class="cart-item-title">${escapeHtml(item.name)}</div>
                    <div class="cart-item-price">${escapeHtml(item.unit)} • ₹${item.price} each</div>
                </div>
            </div>
            <div style="display:flex; align-items:center; gap:1rem;">
                <div class="qty-control">
                    <button type="button" class="qty-btn" data-qty-dec="${escapeHtml(item.productId)}">-</button>
                    <span class="qty-number">${item.quantity}</span>
                    <button type="button" class="qty-btn" data-qty-inc="${escapeHtml(item.productId)}" data-stock="${item.stock || 100}">+</button>
                </div>
                <div style="font-weight:800; min-width:60px; text-align:right;">₹${item.price * item.quantity}</div>
                <button type="button" data-remove-cart="${escapeHtml(item.productId)}" style="background:transparent; border:none; cursor:pointer; font-size:1.1rem;" title="Remove">🗑️</button>
            </div>
        </div>`).join("");

    container.innerHTML = `
        <div class="cart-layout">
            <div class="cart-items-card">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; padding-bottom:0.75rem; border-bottom:1px solid var(--border-color);">
                    <span style="font-weight:700; color:var(--text-muted);">${getCartCount()} Items in Cart</span>
                    <button type="button" id="clearCartBtn" style="background:transparent; border:none; color:#ef4444; font-weight:700; cursor:pointer;">Clear Cart ✕</button>
                </div>
                ${rows}
            </div>
            <div>
                <div class="bill-summary-card">
                    <h3 style="font-size:1.15rem; font-weight:800; margin-bottom:1.25rem;">Bill Summary</h3>
                    <div class="bill-row"><span>Item Total</span><span>₹${itemsTotal}</span></div>
                    <div class="bill-row"><span>Delivery Fee</span><span style="color:var(--primary-color); font-weight:700;">FREE</span></div>
                    <div class="bill-row"><span>Handling Charge</span><span>₹2</span></div>
                    <div class="bill-row bill-total"><span>Grand Total</span><span>₹${grandTotal}</span></div>
                    <div style="margin-top:1.5rem;"><a href="/checkout" class="btn-primary">Proceed to Checkout →</a></div>
                </div>
            </div>
        </div>`;
}

function renderCheckoutPage() {
    const container = document.getElementById("checkout-page-container");
    if (!container) return;

    const cart = window.userCart;
    if (!cart.length) return (window.location.href = "/cart");

    const itemsTotal = cart.reduce((s, i) => s + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0);
    const itemsBox = document.getElementById("checkout-order-items");
    if (itemsBox) {
        itemsBox.innerHTML = cart.map((item) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:0.75rem 0; border-bottom:1px dashed var(--border-color);">
                <div style="display:flex; align-items:center; gap:0.75rem;">
                    <img src="${escapeHtml(item.image || FALLBACK_IMG)}" style="width:45px; height:45px; object-fit:contain; border-radius:4px;">
                    <div>
                        <div style="font-weight:700; font-size:0.9rem;">${escapeHtml(item.name)}</div>
                        <div style="font-size:0.8rem; color:var(--text-muted);">Qty: ${item.quantity} × ₹${item.price}</div>
                    </div>
                </div>
                <div style="font-weight:800;">₹${item.price * item.quantity}</div>
            </div>`).join("");
    }

    const countEl = document.getElementById("checkout-items-count");
    if (countEl) countEl.textContent = `(${getCartCount()})`;
    document.querySelectorAll(".checkout-items-total").forEach((el) => (el.textContent = `₹${itemsTotal}`));
    document.querySelectorAll(".checkout-grand-total").forEach((el) => (el.textContent = `₹${itemsTotal + 2}`));
}

async function postJson(url, method, body) {
    const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: body ? JSON.stringify(body) : undefined
    });
    return { ok: res.ok, data: await res.json() };
}

document.addEventListener("DOMContentLoaded", () => {
    syncCartUI();

    document.getElementById("register-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = e.target;
        const btn = f.querySelector("button[type='submit']");
        btn.disabled = true;
        try {
            const { ok, data } = await postJson("/register", "POST", {
                name: f.name.value,
                email: f.email.value,
                password: f.password.value,
                address: f.address.value
            });
            if (!ok || !data.success) {
                showToast(data.message || "Registration failed.", "error");
                btn.disabled = false;
                return;
            }
            showToast(data.message);
            setTimeout(() => (window.location.href = "/login"), 1000);
        } catch {
            showToast("Network error.", "error");
            btn.disabled = false;
        }
    });

    document.getElementById("login-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = e.target;
        const btn = f.querySelector("button[type='submit']");
        btn.disabled = true;
        try {
            const { ok, data } = await postJson("/login", "POST", { email: f.email.value, password: f.password.value });
            if (!ok || !data.success) {
                showToast(data.message || "Login failed.", "error");
                btn.disabled = false;
                return;
            }
            showToast(data.message);
            setTimeout(() => (window.location.href = data.data.redirectUrl || "/"), 800);
        } catch {
            showToast("Network error.", "error");
            btn.disabled = false;
        }
    });

    document.getElementById("profile-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = e.target;
        const { ok, data } = await postJson("/profile", "PUT", { name: f.name.value, address: f.address.value });
        if (ok && data.success) {
            showToast(data.message);
            setTimeout(() => window.location.reload(), 600);
        } else {
            showToast(data.message || "Profile update failed.", "error");
        }
    });

    document.getElementById("checkout-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!window.userCart.length) return showToast("Your cart is empty.", "error");

        const btn = document.getElementById("place-order-btn");
        if (btn) btn.disabled = true;
        try {
            const { ok, data } = await postJson("/orders", "POST", {
                address: e.target.deliveryAddress.value,
                items: window.userCart.map((i) => ({ productId: i.productId, quantity: i.quantity }))
            });
            if (!ok || !data.success) {
                showToast(data.message || "Order failed.", "error");
                if (btn) btn.disabled = false;
                return;
            }
            window.userCart = [];
            localStorage.removeItem(CART_KEY);
            syncCartUI();
            showToast("Order placed successfully! 🚀");
            setTimeout(() => (window.location.href = "/orders"), 900);
        } catch {
            showToast("Server error placing order.", "error");
            if (btn) btn.disabled = false;
        }
    });

    document.getElementById("add-product-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = e.target;
        const { ok, data } = await postJson("/products", "POST", {
            name: f.name.value,
            brand: f.brand.value,
            category: f.category.value,
            price: f.price.value,
            quantity: f.quantity.value,
            unit: f.unit.value,
            image: f.image.value,
            description: f.description.value
        });
        if (ok && data.success) {
            showToast(data.message);
            setTimeout(() => window.location.reload(), 500);
        } else {
            showToast(data.message || "Failed to add product.", "error");
        }
    });

    document.getElementById("add-category-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = e.target;
        const { ok, data } = await postJson("/categories", "POST", {
            name: f.name.value,
            description: f.description.value,
            image: f.image.value
        });
        if (ok && data.success) {
            showToast(data.message);
            setTimeout(() => window.location.reload(), 500);
        } else {
            showToast(data.message || "Failed to add category.", "error");
        }
    });

    document.querySelectorAll('a[href="/logout"]').forEach((link) => {
        link.addEventListener("click", () => localStorage.removeItem(CART_KEY));
    });
});

document.body.addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-add-cart]");
    if (addBtn) return handleAddToCart(addBtn.getAttribute("data-add-cart"));

    const incBtn = e.target.closest("[data-qty-inc]");
    if (incBtn) return changeQty(incBtn.getAttribute("data-qty-inc"), 1, incBtn.getAttribute("data-stock"));

    const decBtn = e.target.closest("[data-qty-dec]");
    if (decBtn) return changeQty(decBtn.getAttribute("data-qty-dec"), -1);

    const remBtn = e.target.closest("[data-remove-cart]");
    if (remBtn) return removeCartItem(remBtn.getAttribute("data-remove-cart"));

    if (e.target.id === "clearCartBtn") return clearCart();

    const cancelBtn = e.target.closest("[data-cancel-order]");
    if (cancelBtn) {
        const id = cancelBtn.getAttribute("data-cancel-order");
        return confirmDialog("Cancel Order", "Cancel this order and restore product stock?", async () => {
            const { ok, data } = await postJson(`/orders/${id}/cancel`, "PUT");
            if (ok && data.success) {
                showToast(data.message);
                setTimeout(() => window.location.reload(), 500);
            } else {
                showToast(data.message || "Cancel failed", "error");
            }
        });
    }

    const delProd = e.target.closest("[data-delete-product]");
    if (delProd) {
        const id = delProd.getAttribute("data-delete-product");
        return confirmDialog("Delete Product", "Delete this product from catalog?", async () => {
            const { ok, data } = await postJson(`/products/${id}`, "DELETE");
            if (ok && data.success) {
                showToast(data.message);
                setTimeout(() => window.location.reload(), 500);
            } else {
                showToast(data.message || "Delete failed", "error");
            }
        });
    }

    const delCat = e.target.closest("[data-delete-category]");
    if (delCat) {
        const id = delCat.getAttribute("data-delete-category");
        return confirmDialog("Delete Category", "Delete this category?", async () => {
            const { ok, data } = await postJson(`/categories/${id}`, "DELETE");
            if (ok && data.success) {
                showToast(data.message);
                setTimeout(() => window.location.reload(), 500);
            } else {
                showToast(data.message || "Delete failed", "error");
            }
        });
    }

    const editProd = e.target.closest("[data-edit-product]");
    if (editProd) {
        const id = editProd.getAttribute("data-edit-product");
        const name = editProd.getAttribute("data-name");
        const price = editProd.getAttribute("data-price");
        const qty = editProd.getAttribute("data-qty");
        showModal(
            `Edit Product — ${name}`,
            `<form id="editProductModalForm">
                <div class="form-group">
                    <label class="form-label">Price (₹)</label>
                    <input type="number" id="editProdPrice" class="form-control" min="0" value="${escapeHtml(price)}" required>
                </div>
                <div class="form-group" style="margin-bottom:0;">
                    <label class="form-label">Stock Quantity</label>
                    <input type="number" id="editProdQty" class="form-control" min="0" value="${escapeHtml(qty)}" required>
                </div>
            </form>`,
            `<button type="button" class="btn-add" data-modal-close>Cancel</button>
             <button type="button" id="saveProdEditBtn" class="btn-primary" style="width:auto; padding:0.45rem 1rem;">Save</button>`
        );
        document.getElementById("saveProdEditBtn").onclick = async () => {
            const nextPrice = document.getElementById("editProdPrice").value;
            const nextQty = document.getElementById("editProdQty").value;
            const { ok, data } = await postJson(`/products/${id}`, "PUT", { price: nextPrice, quantity: nextQty });
            closeModal();
            if (ok && data.success) {
                showToast("Product updated!");
                setTimeout(() => window.location.reload(), 400);
            } else {
                showToast(data.message || "Update failed", "error");
            }
        };
        return;
    }

    const deliveryBtn = e.target.closest("[data-delivery-status]");
    if (deliveryBtn) {
        const id = deliveryBtn.getAttribute("data-order-id");
        const status = deliveryBtn.getAttribute("data-delivery-status");
        postJson(`/delivery/orders/${id}/status`, "PUT", { status }).then(({ ok, data }) => {
            if (ok && data.success) {
                showToast(data.message);
                setTimeout(() => window.location.reload(), 500);
            } else {
                showToast(data.message || "Update failed", "error");
            }
        });
        return;
    }

    if (e.target.closest("[data-modal-close]") || e.target.id === "blinkitModal") closeModal();
});

document.body.addEventListener("change", async (e) => {
    const orderSelect = e.target.closest("[data-admin-order-field]");
    if (orderSelect) {
        const id = orderSelect.getAttribute("data-order-id");
        const field = orderSelect.getAttribute("data-admin-order-field");
        const { ok, data } = await postJson(`/admin/orders/${id}/status`, "PUT", { [field]: orderSelect.value });
        showToast(ok && data.success ? data.message : data.message || "Update failed", ok && data.success ? "success" : "error");
    }
});

function switchTab(tabId) {
    document.querySelectorAll(".admin-tab-content").forEach((t) => (t.style.display = "none"));
    document.getElementById(tabId).style.display = "block";
}
window.switchTab = switchTab;
window.handleAddToCart = handleAddToCart;
