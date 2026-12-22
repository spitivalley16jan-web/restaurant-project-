# Stage 1: Build all 4 React + Vite portals with subpath bases
FROM node:20-alpine AS frontend-builder

WORKDIR /build

# 1. Customer Portal
COPY customer-portal/frontend/package*.json ./customer/
RUN cd customer && npm ci
COPY customer-portal/frontend ./customer/
RUN cd customer && VITE_BASE_PATH=/customer/ npm run build

# 2. Admin Portal
COPY admin-portal/package*.json ./admin/
RUN cd admin && npm ci
COPY admin-portal ./admin/
RUN cd admin && VITE_BASE_PATH=/admin/ npm run build

# 3. Restaurant Portal
COPY restaurant-portal/package*.json ./restaurant/
RUN cd restaurant && npm ci
COPY restaurant-portal ./restaurant/
RUN cd restaurant && VITE_BASE_PATH=/restaurant/ npm run build

# 4. Delivery Partner Portal
COPY delivery-portal/package*.json ./delivery/
RUN cd delivery && npm ci
COPY delivery-portal ./delivery/
RUN cd delivery && VITE_BASE_PATH=/delivery/ npm run build


# Stage 2: FastAPI + Built Portals
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY customer-portal/backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY customer-portal/backend/app ./app
COPY portal-hub.html ./portal-hub.html

COPY --from=frontend-builder /build/customer/dist ./static_portals/customer
COPY --from=frontend-builder /build/admin/dist ./static_portals/admin
COPY --from=frontend-builder /build/restaurant/dist ./static_portals/restaurant
COPY --from=frontend-builder /build/delivery/dist ./static_portals/delivery

RUN mkdir -p ./uploads

EXPOSE 8000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
