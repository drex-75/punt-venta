// Todas las consultas de datos propios de un puesto usan esto
export const inStore = (req) => ({ storeId: req.user.storeId });
