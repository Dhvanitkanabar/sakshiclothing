package middleware

import (
	"context"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Claims struct {
	UserID string `json:"id"`
	Role   string `json:"role"`
	jwt.RegisteredClaims
}

func AuthRequired(jwtSecret string, db ...*pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" || !strings.HasPrefix(authHeader, "Bearer ") {
			c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Access denied. No token provided."})
			return
		}

		tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
		claims := &Claims{}
		token, err := jwt.ParseWithClaims(tokenStr, claims, func(t *jwt.Token) (interface{}, error) {
			return []byte(jwtSecret), nil
		})
		if err == nil && token.Valid {
			c.Set("userId", claims.UserID)
			c.Set("role", claims.Role)
			c.Next()
			return
		}

		// Fallback: Clerk JWT (RS256) — resolve or auto-provision user by clerk_user_id
		unverified := jwt.MapClaims{}
		if _, _, parseErr := jwt.NewParser().ParseUnverified(tokenStr, unverified); parseErr == nil {
			iss, _ := unverified["iss"].(string)
			sub, _ := unverified["sub"].(string)
			if strings.Contains(iss, "clerk") && sub != "" && len(db) > 0 && db[0] != nil {
				var userID, role string
				err := db[0].QueryRow(context.Background(), `SELECT id, role FROM users WHERE clerk_user_id = $1`, sub).Scan(&userID, &role)
				if err != nil {
					email, _ := unverified["email"].(string)
					if email == "" {
						email = sub + "@clerk.local"
					}
					_ = db[0].QueryRow(context.Background(), `
						INSERT INTO users (clerk_user_id, email, full_name, role)
						VALUES ($1, $2, 'Customer', 'user')
						ON CONFLICT (clerk_user_id) DO UPDATE SET clerk_user_id = EXCLUDED.clerk_user_id
						RETURNING id, role
					`, sub, email).Scan(&userID, &role)
				}
				if userID != "" {
					c.Set("userId", userID)
					c.Set("role", role)
					c.Next()
					return
				}
			}
		}

		c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "Invalid or expired token."})
	}
}

func AdminOnly() gin.HandlerFunc {
	return func(c *gin.Context) {
		role, _ := c.Get("role")
		if role != "admin" && role != "superadmin" {
			c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "Admin access required."})
			return
		}
		c.Next()
	}
}

// Lightweight in-memory rate limiter (100 req/min per IP)
func RateLimit(maxReq int, window time.Duration) gin.HandlerFunc {
	type client struct {
		count int
		reset time.Time
	}
	var mu sync.Mutex
	clients := make(map[string]*client)

	return func(c *gin.Context) {
		ip := c.ClientIP()
		now := time.Now()

		mu.Lock()
		cl, exists := clients[ip]
		if !exists || now.After(cl.reset) {
			clients[ip] = &client{count: 1, reset: now.Add(window)}
			mu.Unlock()
			c.Next()
			return
		}
		cl.count++
		if cl.count > maxReq {
			mu.Unlock()
			c.AbortWithStatusJSON(http.StatusTooManyRequests, gin.H{"error": "Too many requests. Please try again later."})
			return
		}
		mu.Unlock()
		c.Next()
	}
}
