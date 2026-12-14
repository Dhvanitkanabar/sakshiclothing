package models

import (
	"encoding/json"
	"time"
)

type User struct {
	ID            string    `json:"_id"`
	ClerkUserID   *string   `json:"clerkUserId,omitempty"`
	Email         string    `json:"email"`
	FullName      string    `json:"fullName"`
	Phone         *string   `json:"phone,omitempty"`
	PasswordHash  string    `json:"-"`
	Role          string    `json:"role"`
	LoyaltyPoints int       `json:"loyaltyPoints"`
	IsActive      bool      `json:"isActive"`
	IsBlocked     bool      `json:"isBlocked"`
	CreatedAt     time.Time `json:"createdAt"`
}

type Category struct {
	ID           string    `json:"_id"`
	Name         string    `json:"name" binding:"required"`
	Slug         string    `json:"slug" binding:"required"`
	ParentID     *string   `json:"parent,omitempty"`
	ImageURL     *string   `json:"imageUrl,omitempty"`
	DisplayOrder int       `json:"displayOrder"`
	IsActive     bool      `json:"isActive"`
	CreatedAt    time.Time `json:"createdAt"`
}

type Product struct {
	ID            string          `json:"_id"`
	Name          string          `json:"name" binding:"required"`
	Slug          string          `json:"slug" binding:"required"`
	Description   *string         `json:"description,omitempty"`
	CategoryID    *string         `json:"category,omitempty"`
	BasePrice     float64         `json:"basePrice" binding:"required,gte=0"`
	DiscountPrice *float64        `json:"discountPrice,omitempty"`
	ThumbnailURL  *string         `json:"thumbnailUrl,omitempty"`
	Images        json.RawMessage `json:"images"`
	TotalStock    int             `json:"totalStock" binding:"gte=0"`
	IsPublished   bool            `json:"isPublished"`
	CreatedAt     time.Time       `json:"createdAt"`
}

type CartItem struct {
	ID        string  `json:"_id"`
	UserID    string  `json:"userId"`
	ProductID string  `json:"productId" binding:"required"`
	VariantID *string `json:"variantId,omitempty"`
	Quantity  int     `json:"quantity" binding:"required,gt=0"`
	Name      string  `json:"name,omitempty"`
	Price     float64 `json:"price,omitempty"`
	ImageURL  *string `json:"imageUrl,omitempty"`
}

type OrderItem struct {
	ID        string  `json:"_id"`
	OrderID   string  `json:"orderId"`
	ProductID string  `json:"productId"`
	VariantID *string `json:"variantId,omitempty"`
	Name      string  `json:"name"`
	Size      *string `json:"size,omitempty"`
	Quantity  int     `json:"quantity"`
	Price     float64 `json:"price"`
}

type Order struct {
	ID                string          `json:"_id"`
	OrderNumber       string          `json:"orderNumber"`
	UserID            string          `json:"customer"`
	ShippingAddress   json.RawMessage `json:"shippingAddress"`
	ItemsTotal        float64         `json:"itemsTotal"`
	Discount          float64         `json:"discount"`
	ShippingCharges   float64         `json:"shippingCharges"`
	GrandTotal        float64         `json:"grandTotal"`
	OrderStatus       string          `json:"orderStatus"`
	PaymentStatus     string          `json:"paymentStatus"`
	PaymentMethod     string          `json:"paymentMethod"`
	RazorpayOrderID   *string         `json:"razorpayOrderId,omitempty"`
	RazorpayPaymentID *string         `json:"razorpayPaymentId,omitempty"`
	Items             []OrderItem     `json:"products,omitempty"`
	CreatedAt         time.Time       `json:"createdAt"`
}
