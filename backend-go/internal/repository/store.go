package repository

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/Dhvanitkanabar/sakshiclothing/backend-go/internal/models"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	DB *pgxpool.Pool
}

func NewStore(db *pgxpool.Pool) *Store {
	return &Store{DB: db}
}

func (s *Store) CreateUser(ctx context.Context, email, fullName, passwordHash, role string) (*models.User, error) {
	u := &models.User{}
	err := s.DB.QueryRow(ctx, `
		INSERT INTO users (email, full_name, password_hash, role)
		VALUES ($1, $2, $3, $4)
		RETURNING id, email, full_name, role, loyalty_points, is_active, is_blocked, created_at
	`, email, fullName, passwordHash, role).Scan(
		&u.ID, &u.Email, &u.FullName, &u.Role, &u.LoyaltyPoints, &u.IsActive, &u.IsBlocked, &u.CreatedAt,
	)
	return u, err
}

func (s *Store) GetUserByEmail(ctx context.Context, email string) (*models.User, error) {
	u := &models.User{}
	err := s.DB.QueryRow(ctx, `
		SELECT id, email, full_name, password_hash, role, loyalty_points, is_active, is_blocked, created_at
		FROM users WHERE email = $1
	`, email).Scan(
		&u.ID, &u.Email, &u.FullName, &u.PasswordHash, &u.Role, &u.LoyaltyPoints, &u.IsActive, &u.IsBlocked, &u.CreatedAt,
	)
	return u, err
}

func (s *Store) GetUserByID(ctx context.Context, id string) (*models.User, error) {
	u := &models.User{}
	err := s.DB.QueryRow(ctx, `
		SELECT id, email, full_name, phone, role, loyalty_points, is_active, is_blocked, created_at
		FROM users WHERE id = $1
	`, id).Scan(
		&u.ID, &u.Email, &u.FullName, &u.Phone, &u.Role, &u.LoyaltyPoints, &u.IsActive, &u.IsBlocked, &u.CreatedAt,
	)
	return u, err
}

func (s *Store) ListProducts(ctx context.Context, page, limit int, search, categoryID string) ([]models.Product, error) {
	offset := (page - 1) * limit
	rows, err := s.DB.Query(ctx, `
		SELECT id, name, slug, description, category_id, base_price, discount_price, thumbnail_url, images, total_stock, is_published, created_at
		FROM products
		WHERE is_published = TRUE
		  AND ($1 = '' OR name ILIKE '%' || $1 || '%')
		  AND ($2 = '' OR category_id::text = $2)
		ORDER BY created_at DESC
		LIMIT $3 OFFSET $4
	`, search, categoryID, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var products []models.Product
	for rows.Next() {
		var p models.Product
		if err := rows.Scan(&p.ID, &p.Name, &p.Slug, &p.Description, &p.CategoryID, &p.BasePrice, &p.DiscountPrice, &p.ThumbnailURL, &p.Images, &p.TotalStock, &p.IsPublished, &p.CreatedAt); err != nil {
			return nil, err
		}
		products = append(products, p)
	}
	return products, rows.Err()
}

func (s *Store) GetProductByID(ctx context.Context, id string) (*models.Product, error) {
	p := &models.Product{}
	err := s.DB.QueryRow(ctx, `
		SELECT id, name, slug, description, category_id, base_price, discount_price, thumbnail_url, images, total_stock, is_published, created_at
		FROM products WHERE id::text = $1 OR slug = $1 LIMIT 1
	`, id).Scan(&p.ID, &p.Name, &p.Slug, &p.Description, &p.CategoryID, &p.BasePrice, &p.DiscountPrice, &p.ThumbnailURL, &p.Images, &p.TotalStock, &p.IsPublished, &p.CreatedAt)
	return p, err
}

func (s *Store) ListProductReviews(ctx context.Context, productID string) ([]map[string]any, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT r.id, r.rating, r.comment, r.is_verified, r.created_at, u.full_name
		FROM reviews r
		LEFT JOIN users u ON u.id = r.user_id
		WHERE r.product_id::text = $1
		ORDER BY r.created_at DESC
	`, productID)
	if err != nil {
		return []map[string]any{}, nil
	}
	defer rows.Close()
	var out []map[string]any
	for rows.Next() {
		var id, comment, fullName string
		var rating int
		var isVerified bool
		var createdAt any
		if err := rows.Scan(&id, &rating, &comment, &isVerified, &createdAt, &fullName); err == nil {
			out = append(out, map[string]any{
				"_id": id, "rating": rating, "comment": comment, "isVerified": isVerified, "createdAt": createdAt, "user": map[string]any{"fullName": fullName},
			})
		}
	}
	if out == nil {
		out = []map[string]any{}
	}
	return out, nil
}

func (s *Store) CreateProduct(ctx context.Context, p *models.Product) error {
	if len(p.Images) == 0 {
		p.Images = json.RawMessage("[]")
	}
	return s.DB.QueryRow(ctx, `
		INSERT INTO products (name, slug, description, category_id, base_price, discount_price, thumbnail_url, images, total_stock, is_published)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		RETURNING id, created_at
	`, p.Name, p.Slug, p.Description, p.CategoryID, p.BasePrice, p.DiscountPrice, p.ThumbnailURL, p.Images, p.TotalStock, p.IsPublished).Scan(&p.ID, &p.CreatedAt)
}

func (s *Store) GetCart(ctx context.Context, userID string) ([]models.CartItem, float64, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT c.id, c.user_id, c.product_id, c.variant_id, c.quantity, p.name, COALESCE(p.discount_price, p.base_price), p.thumbnail_url
		FROM cart_items c
		JOIN products p ON p.id = c.product_id
		WHERE c.user_id = $1
		ORDER BY c.created_at DESC
	`, userID)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()

	var items []models.CartItem
	var total float64
	for rows.Next() {
		var item models.CartItem
		if err := rows.Scan(&item.ID, &item.UserID, &item.ProductID, &item.VariantID, &item.Quantity, &item.Name, &item.Price, &item.ImageURL); err != nil {
			return nil, 0, err
		}
		total += item.Price * float64(item.Quantity)
		items = append(items, item)
	}
	return items, total, rows.Err()
}

func (s *Store) AddToCart(ctx context.Context, userID, productID string, variantID *string, qty int) error {
	_, err := s.DB.Exec(ctx, `
		INSERT INTO cart_items (user_id, product_id, variant_id, quantity)
		VALUES ($1, $2, $3, $4)
		ON CONFLICT (user_id, product_id, variant_id)
		DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity
	`, userID, productID, variantID, qty)
	return err
}

// CreateOrderFromCart executes an ACID transaction: locks stock, decrements inventory, creates order, awards 5 coins/product, clears cart.
func (s *Store) CreateOrderFromCart(ctx context.Context, userID string, shippingAddr json.RawMessage, shippingFee float64) (*models.Order, error) {
	tx, err := s.DB.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)

	items, itemsTotal, err := s.GetCart(ctx, userID)
	if err != nil || len(items) == 0 {
		return nil, fmt.Errorf("cart is empty")
	}

	for _, it := range items {
		tag, err := tx.Exec(ctx, `
			UPDATE products SET total_stock = total_stock - $1, updated_at = NOW()
			WHERE id = $2 AND total_stock >= $1
		`, it.Quantity, it.ProductID)
		if err != nil || tag.RowsAffected() == 0 {
			return nil, fmt.Errorf("insufficient stock for %s", it.Name)
		}
	}

	grandTotal := itemsTotal + shippingFee
	orderNum := fmt.Sprintf("ORDERSC-%d", len(items)+100)
	order := &models.Order{
		OrderNumber:     orderNum,
		UserID:          userID,
		ShippingAddress: shippingAddr,
		ItemsTotal:      itemsTotal,
		ShippingCharges: shippingFee,
		GrandTotal:      grandTotal,
		OrderStatus:     "confirmed",
		PaymentStatus:   "pending",
		PaymentMethod:   "razorpay",
	}

	err = tx.QueryRow(ctx, `
		INSERT INTO orders (order_number, user_id, shipping_address, items_total, shipping_charges, grand_total, order_status, payment_status, payment_method)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id, created_at
	`, order.OrderNumber, order.UserID, order.ShippingAddress, order.ItemsTotal, order.ShippingCharges, order.GrandTotal, order.OrderStatus, order.PaymentStatus, order.PaymentMethod).Scan(&order.ID, &order.CreatedAt)
	if err != nil {
		return nil, err
	}

	for _, it := range items {
		if _, err := tx.Exec(ctx, `
			INSERT INTO order_items (order_id, product_id, variant_id, name, quantity, price)
			VALUES ($1, $2, $3, $4, $5, $6)
		`, order.ID, it.ProductID, it.VariantID, it.Name, it.Quantity, it.Price); err != nil {
			return nil, err
		}
	}

	// Award 5 Atelier Coins per product & clear cart
	earnedCoins := len(items) * 5
	if _, err := tx.Exec(ctx, `UPDATE users SET loyalty_points = loyalty_points + $1 WHERE id = $2`, earnedCoins, userID); err != nil {
		return nil, err
	}
	if _, err := tx.Exec(ctx, `DELETE FROM cart_items WHERE user_id = $1`, userID); err != nil {
		return nil, err
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	return order, nil
}

func (s *Store) GetUserOrders(ctx context.Context, userID string) ([]models.Order, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT id, order_number, user_id, shipping_address, items_total, discount, shipping_charges, grand_total, order_status, payment_status, payment_method, created_at
		FROM orders WHERE user_id = $1 ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var orders []models.Order
	for rows.Next() {
		var o models.Order
		if err := rows.Scan(&o.ID, &o.OrderNumber, &o.UserID, &o.ShippingAddress, &o.ItemsTotal, &o.Discount, &o.ShippingCharges, &o.GrandTotal, &o.OrderStatus, &o.PaymentStatus, &o.PaymentMethod, &o.CreatedAt); err != nil {
			return nil, err
		}
		orders = append(orders, o)
	}
	return orders, rows.Err()
}

func (s *Store) ListCategories(ctx context.Context) ([]models.Category, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT id, name, slug, parent_id, image_url, display_order, is_active, created_at
		FROM categories WHERE is_active = TRUE ORDER BY display_order ASC, name ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []models.Category
	for rows.Next() {
		var c models.Category
		if err := rows.Scan(&c.ID, &c.Name, &c.Slug, &c.ParentID, &c.ImageURL, &c.DisplayOrder, &c.IsActive, &c.CreatedAt); err == nil {
			out = append(out, c)
		}
	}
	if out == nil {
		out = []models.Category{}
	}
	return out, rows.Err()
}

func (s *Store) ListBanners(ctx context.Context) ([]map[string]any, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT id, title, subtitle, image_url, link_url, display_order
		FROM banners WHERE is_active = TRUE ORDER BY display_order ASC
	`)
	if err != nil {
		return []map[string]any{}, nil
	}
	defer rows.Close()
	var out []map[string]any
	for rows.Next() {
		var id string
		var title, subtitle, imageURL, linkURL *string
		var order int
		if err := rows.Scan(&id, &title, &subtitle, &imageURL, &linkURL, &order); err == nil {
			out = append(out, map[string]any{
				"_id": id, "title": title, "subtitle": subtitle, "imageUrl": imageURL, "linkUrl": linkURL, "displayOrder": order,
			})
		}
	}
	if out == nil {
		out = []map[string]any{}
	}
	return out, nil
}

func (s *Store) GetWishlist(ctx context.Context, userID string) ([]models.Product, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT p.id, p.name, p.slug, p.description, p.category_id, p.base_price, p.discount_price, p.thumbnail_url, p.images, p.total_stock, p.is_published, p.created_at
		FROM wishlists w
		JOIN products p ON p.id = w.product_id
		WHERE w.user_id = $1
		ORDER BY w.created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []models.Product
	for rows.Next() {
		var p models.Product
		if err := rows.Scan(&p.ID, &p.Name, &p.Slug, &p.Description, &p.CategoryID, &p.BasePrice, &p.DiscountPrice, &p.ThumbnailURL, &p.Images, &p.TotalStock, &p.IsPublished, &p.CreatedAt); err == nil {
			out = append(out, p)
		}
	}
	if out == nil {
		out = []models.Product{}
	}
	return out, rows.Err()
}

func (s *Store) ToggleWishlist(ctx context.Context, userID, productID string) (bool, error) {
	tag, err := s.DB.Exec(ctx, `DELETE FROM wishlists WHERE user_id = $1 AND product_id = $2`, userID, productID)
	if err != nil {
		return false, err
	}
	if tag.RowsAffected() > 0 {
		return false, nil
	}
	_, err = s.DB.Exec(ctx, `INSERT INTO wishlists (user_id, product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, userID, productID)
	return true, err
}

func (s *Store) ListAddresses(ctx context.Context, userID string) ([]map[string]any, error) {
	rows, err := s.DB.Query(ctx, `
		SELECT id, full_name, phone, house_number, street, area, city, state, country, pincode, landmark, is_default
		FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var out []map[string]any
	for rows.Next() {
		var id, fullName, phone, house, street, area, city, state, country, pincode string
		var landmark *string
		var isDefault bool
		if err := rows.Scan(&id, &fullName, &phone, &house, &street, &area, &city, &state, &country, &pincode, &landmark, &isDefault); err == nil {
			out = append(out, map[string]any{
				"_id": id, "fullName": fullName, "phone": phone, "houseNumber": house,
				"street": street, "area": area, "city": city, "state": state,
				"country": country, "pincode": pincode, "landmark": landmark, "isDefault": isDefault,
			})
		}
	}
	if out == nil {
		out = []map[string]any{}
	}
	return out, rows.Err()
}

func (s *Store) AddSubscriber(ctx context.Context, email string) error {
	_, err := s.DB.Exec(ctx, `INSERT INTO subscribers (email) VALUES ($1) ON CONFLICT (email) DO NOTHING`, email)
	return err
}
