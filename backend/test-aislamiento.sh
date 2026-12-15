#!/bin/bash
API="http://localhost:3000"

read -s -p "Contraseña encargado 1: " P1; echo
read -s -p "Contraseña encargado 2: " P2; echo

# Extrae el primer "id" numérico de una respuesta JSON
get_id() { grep -o '"id":[0-9]*' | head -1 | cut -d: -f2; }

login() {
  curl -s -X POST "$API/api/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$1\",\"password\":\"$2\"}" \
  | grep -o '"token":"[^"]*"' | cut -d'"' -f4
}

TOKEN1=$(login "encargado1@punto.com" "$P1")
TOKEN2=$(login "encargado2@punto.com" "$P2")

if [ -z "$TOKEN1" ] || [ -z "$TOKEN2" ]; then
  echo "No se pudo iniciar sesión con uno de los encargados. Revisa las contraseñas."
  exit 1
fi

echo
echo "=== CASO 1: puesto 1 crea categoría y producto (esperado: 201) ==="
CAT_ID=$(curl -s -X POST "$API/api/categories" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN1" \
  -d '{"name":"Prueba aislamiento"}' | get_id)
echo "Categoría creada con id: $CAT_ID"

PROD_RESP=$(curl -s -w "\nHTTP %{http_code}" -X POST "$API/api/products" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN1" \
  -d "{\"categoryId\":$CAT_ID,\"name\":\"Producto aislamiento\",\"purchasePrice\":5,\"sellPrice\":10,\"stock\":5}")
echo "$PROD_RESP"
PROD_ID=$(echo "$PROD_RESP" | get_id)
echo "Producto id: $PROD_ID"

echo
echo "=== CASO 2: puesto 2 consulta productos (esperado: lista sin el producto del puesto 1) ==="
curl -s "$API/api/products" -H "Authorization: Bearer $TOKEN2"
echo

echo
echo "=== CASO 3: puesto 2 intenta editar el producto del puesto 1 (esperado: 404) ==="
curl -s -w "\nHTTP %{http_code}\n" -X PUT "$API/api/products/$PROD_ID" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN2" \
  -d '{"sellPrice":1}'

echo
echo "=== CASO 4: puesto 2 intenta vender el producto del puesto 1 (esperado: 400 'de otro puesto') ==="
curl -s -w "\nHTTP %{http_code}\n" -X POST "$API/api/sales" \
  -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN2" \
  -d "{\"paymentMethod\":\"efectivo\",\"items\":[{\"productId\":$PROD_ID,\"quantity\":1}]}"

echo
echo "=== Fin de la prueba ==="
