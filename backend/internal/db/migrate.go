package db

import (
	"context"
	"embed"
	"fmt"
	"io/fs"
	"log"

	"github.com/jackc/pgx/v5/pgxpool"
)

// The comment below is a compiler instruction, not a normal comment:
// it copies every .sql file in migrations/ into the compiled program.
// No space between // and go:embed, or it's ignored.
//
//go:embed migrations/*.sql
var migrationFiles embed.FS

// Migrate runs every migration that hasn't run yet, in filename order.
func Migrate(ctx context.Context, pool *pgxpool.Pool) error {
	// The table that remembers which files already ran.
	// "if not exists" makes this safe to run on every startup.
	_, err := pool.Exec(ctx, `
    create table if not exists schema_migrations (
      name text primary key, 
      applied_at timestamptz not null default now()
  )`)

	if err != nil {
		return fmt.Errorf("create schema_migrations: %w", err)
	}

	// ReadDir returns the files sorted by name, so 001 runs before 002.
	entries, err := fs.ReadDir(migrationFiles, "migrations")
	if err != nil {
		return fmt.Errorf("read migrations folder: %w", err)
	}

	for _, entry := range entries {
		if err := applyMigration(ctx, pool, entry.Name()); err != nil {
			return err
		}
	}

	return nil
}

// applyMigration runs one file, unless it already ran.
// Everything happens in one transaction: if any step fails,
// none of it is saved.
func applyMigration(ctx context.Context, pool *pgxpool.Pool, name string) error {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return fmt.Errorf("begin %s: %w", name, err)
	}

	// Undo everything if we return early with an error.
	// After a successful commit, this does nothing.
	defer tx.Rollback(ctx)

	var alreadyApplied bool
	err = tx.QueryRow(ctx, "select exists (select 1 from schema_migrations where name = $1)", name).Scan(&alreadyApplied)
	if err != nil {
		return fmt.Errorf("check %s: %w", name, err)
	}

	if alreadyApplied {
		return nil
	}

	sql, err := migrationFiles.ReadFile("migrations/" + name)
	if err != nil {
		return fmt.Errorf("read %s: %w", name, err)
	}

	// Exec with no arguments can run a whole file of statements at once.
	if _, err := tx.Exec(ctx, string(sql)); err != nil {
		return fmt.Errorf("run %s: %w", name, err)
	}

	if _, err := tx.Exec(ctx, "insert into schema_migrations (name) values ($1)", name); err != nil {
		return fmt.Errorf("record %s: %w", name, err)
	}

	if err := tx.Commit(ctx); err != nil {
		return fmt.Errorf("commit %s: %w", name, err)
	}

	log.Printf("Applied migration %s", name)
	return nil
}
