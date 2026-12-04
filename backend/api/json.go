package api

import (
	"encoding/json"
	"log"
	"net/http"
)

// writeJSON sends v as JSON with the given status code.
// "any" means v can be any type: a struct, a slice, a map...
func writeJSON(w http.ResponseWriter, status int, v any) {
	// Turn v into JSON bytes first, before sending anything.
	// If this fails we can still send a clean 500, because
	// no status or headers have gone out yet.
	data, err := json.Marshal(v)
	if err != nil {
		log.Printf("encode response: %v", err)
		http.Error(w, "internal error", http.StatusInternalServerError)
		return
	}

	// Order matters: headers, then status, then body.
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)

	// This only fails if the client went away, so just log it.
	if _, err := w.Write(data); err != nil {
		log.Printf("write response: %v", err)
	}
}
