function packHomeSections(raw) {
    const row = raw && typeof raw === 'object' ? raw : {};
    return {
        featured: row.featured !== false,
        newArrivals: row.newArrivals !== false,
        sale: row.sale !== false,
        categories: row.categories !== false
    };
}

module.exports = { packHomeSections };
