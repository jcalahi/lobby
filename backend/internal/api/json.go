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

// writeError sends an error as {"error": "message"}
// so the frontend always finds errors int he same place.
func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}

// readJSON reads the request body into dst, which must be a pointer
// (e.g. &input) so Decode can fill it in.
func readJSON(w http.ResponseWriter, r *http.Request, dst any) error {
	// Refuse bodies over 1 MB, so nobody can send us a huge upload.
	// 1 < 20 is 1,048,576: the number 1 shifted left 20 bits.
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)

	dec := json.NewDecoder(r.Body)

	// A field we don't expect is an error, not silently ignored.
	// Catches typos like { "courtCont": 3 }.
	dec.DisallowUnknownFields()

	return dec.Decode(dst)
}
