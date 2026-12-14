package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/Dhvanitkanabar/sakshiclothing/backend-go/internal/config"
	"github.com/Dhvanitkanabar/sakshiclothing/backend-go/internal/handler"
	"github.com/Dhvanitkanabar/sakshiclothing/backend-go/internal/middleware"
	"github.com/Dhvanitkanabar/sakshiclothing/backend-go/internal/repository"
	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("[Config] %v", err)
	}

	ctx := context.Background()
	dbPool, err := config.NewDBPool(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("[Database] Failed to connect: %v", err)
	}
	defer dbPool.Close()
	log.Println("[Database] Connected to Neon PostgreSQL")

	store := repository.NewStore(dbPool)
	h := handler.New(store, cfg.JWTSecret)

	r := gin.New()
	r.Use(gin.Logger(), gin.Recovery())
	r.Use(middleware.RateLimit(120, time.Minute))
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{cfg.ClientURL, cfg.AdminURL, "http://localhost:3001", "http://localhost:5173"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}))

	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{"status": "ok", "runtime": "go"})
	})

	v1 := r.Group("/api/v1")
	{
		v1.GET("/health", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{"status": "ok", "runtime": "go"})
		})
		v1.GET("/app-version", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{"success": true, "version": "1.0.3", "minVersion": "1.0.0"})
		})
		v1.POST("/auth/register", h.Register)
		v1.POST("/auth/login", h.Login)
		v1.POST("/auth/admin/login", h.Login)
		v1.GET("/products", h.ListProducts)
		v1.GET("/products/:id", h.GetProductByID)
		v1.GET("/search", h.ListProducts)
		v1.GET("/reviews/product/:id", h.ListProductReviews)
		v1.GET("/categories", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{"success": true, "data": []any{}})
		})
		v1.GET("/cms/homepage", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{"success": true, "data": gin.H{"banners": []any{}, "sections": []any{}}})
		})
		v1.GET("/cms/banners", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{"success": true, "data": []any{}})
		})
		v1.GET("/cms/settings", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{"success": true, "data": gin.H{"freeShippingThreshold": 300, "shippingFee": 1}})
		})
		v1.GET("/orders/track", func(c *gin.Context) {
			c.JSON(http.StatusNotFound, gin.H{"success": false, "message": "Order not found"})
		})
		v1.POST("/subscribers", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{"success": true, "message": "Subscribed"})
		})

		auth := v1.Group("")
		auth.Use(middleware.AuthRequired(cfg.JWTSecret, dbPool))
		{
			auth.GET("/auth/me", h.GetProfile)
			auth.GET("/auth/profile", h.GetProfile)
			auth.GET("/wishlist", func(c *gin.Context) {
				c.JSON(http.StatusOK, gin.H{"success": true, "data": []any{}})
			})
			auth.POST("/wishlist/toggle", func(c *gin.Context) {
				c.JSON(http.StatusOK, gin.H{"success": true, "wishlisted": true})
			})
			auth.GET("/addresses", func(c *gin.Context) {
				c.JSON(http.StatusOK, gin.H{"success": true, "data": []any{}})
			})
			auth.GET("/cart", h.GetCart)
			auth.POST("/cart", h.AddToCart)
			auth.POST("/cart/add", h.AddToCart)
			auth.POST("/cart/quote", func(c *gin.Context) {
				c.JSON(http.StatusOK, gin.H{"success": true, "data": gin.H{"totals": gin.H{"shippingCharges": 1, "discount": 0}}})
			})
			auth.GET("/orders", h.GetOrders)
			auth.POST("/orders", h.CreateOrder)

			admin := auth.Group("")
			admin.Use(middleware.AdminOnly())
			{
				admin.POST("/products", h.CreateProduct)
				admin.GET("/dashboard/stats", func(c *gin.Context) {
					c.JSON(http.StatusOK, gin.H{"success": true, "data": gin.H{}})
				})
			}
		}
	}

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           r,
		ReadHeaderTimeout: 10 * time.Second,
	}

	go func() {
		log.Printf("[Server] Listening on :%s", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("[Server] Listen error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("[Server] Shutting down gracefully...")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Fatalf("[Server] Forced shutdown: %v", err)
	}
	log.Println("[Server] Exited cleanly")
}
