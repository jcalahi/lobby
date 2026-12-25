/** Sends a request to the backend. Throws an error with a readable message if it fails. */
const send = async (method: string, path: string, body?: object) => {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(
      typeof error?.detail === 'string'
        ? error.detail
        : 'Something went wrong. Please try again.',
    );
  }

  return response;
};

export { send };
