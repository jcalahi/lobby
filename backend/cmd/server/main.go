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

type dbTime struct {
	Time time.Time `json:"time"`
}

type Response struct {
	Status string `json:"status"`
}

func getDBtime(pool *pgxpool.Pool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")

		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()

		var now time.Time
		if err := pool.QueryRow(ctx, "select now()").Scan(&now); err != nil {
			log.Printf("db-time: query: %v", err)
			w.WriteHeader(http.StatusInternalServerError)
			return
		}

		if err := json.NewEncoder(w).Encode(dbTime{Time: now}); err != nil {
			log.Printf("db-time: write response: %v", err)
		}
	}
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

	if err := db.Migrate(context.Background(), pool); err != nil {
		return err
	}

	mux := http.NewServeMux()

	mux.HandleFunc("GET /health", getHealth(pool))
	mux.HandleFunc("GET /db-time", getDBtime(pool))

	log.Println("Listening on :8080")
	return http.ListenAndServe(":8080", mux)
}

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}
