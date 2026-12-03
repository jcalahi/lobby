package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"os"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jcalahi/lobby/backend/internal/db"
)

type Response struct {
	Status string `json:"status"`
}

// getHealth returns the /health handler. It takes the pool and returns
// a closure, because a handler's own signature has no room for it.
func getHealth(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		// Don't let a stuck database hang the health check.
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()

		if err := pool.Ping(ctx); err != nil {
			log.Printf("health: ping database: %v", err)
			w.WriteHeader(http.StatusServiceUnavailable)
			writeHealth(w, Response{Status: "database unavailable"})
			return
		}

		writeHealth(w, Response{Status: "ok"})
	}
}

func writeHealth(w http.ResponseWriter, res Response) {
	if err := json.NewEncoder(w).Encode(res); err != nil {
		log.Printf("health: write response: %v", err)
	}
}

// run does the real work and returns an error instead of exiting,
// so the deferred pool.Close() runs before the program stops.
func run() error {
	url := os.Getenv("DATABASE_URL")
	if url == "" {
		return errors.New("DATABASE_URL is not set")
	}

	pool, err := db.Connect(context.Background(), url)
	if err != nil {
		return err
	}
	defer pool.Close()

	log.Println("Connected to database")

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", getHealth(pool))

	log.Println("Listening on :8080")
	return http.ListenAndServe(":8080", mux)
}

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}
