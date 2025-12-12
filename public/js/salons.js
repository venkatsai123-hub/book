// Salons List Page
document.addEventListener('DOMContentLoaded', () => {
    const loadingState = document.getElementById('loadingState');
    const salonGrid = document.getElementById('salonGrid');
    const emptyState = document.getElementById('emptyState');
    const cityFilter = document.getElementById('cityFilter');
    const localityFilter = document.getElementById('localityFilter');
    const categoryFilter = document.getElementById('categoryFilter');
    const searchInput = document.getElementById('searchInput');
    const serviceFilterBanner = document.getElementById('serviceFilterBanner');
    const serviceFilterName = document.getElementById('serviceFilterName');

    let allSalons = [];
    let allLocalities = [];
    let serviceFilter = null;

    // Check for service filter from URL
    const urlParams = new URLSearchParams(window.location.search);
    serviceFilter = urlParams.get('service');

    if (serviceFilter) {
        serviceFilterBanner.style.display = 'block';
        serviceFilterName.textContent = decodeURIComponent(serviceFilter);
    }

    // Update auth link
    updateAuthLink();

    // Load salons
    loadSalons();

    // Event listeners
    cityFilter.addEventListener('change', () => {
        updateLocalityFilter();
        applyFilters();
    });
    localityFilter.addEventListener('change', applyFilters);
    categoryFilter.addEventListener('change', applyFilters);
    searchInput.addEventListener('input', debounce(applyFilters, 300));

    async function loadSalons() {
        try {
            // Build query with service filter if present
            let endpoint = '/salons';
            if (serviceFilter) {
                endpoint += `?service=${encodeURIComponent(serviceFilter)}`;
            }

            const data = await apiRequest(endpoint);
            allSalons = data.salons;
            allLocalities = data.filters.localities || [];

            // Populate filters
            populateFilters(data.filters);

            // Display salons
            displaySalons(allSalons);

        } catch (error) {
            console.error('Error loading salons:', error);
            loadingState.style.display = 'none';
            emptyState.style.display = 'block';
        }
    }

    function populateFilters(filters) {
        // Cities
        filters.cities.forEach(city => {
            const option = document.createElement('option');
            option.value = city;
            option.textContent = city;
            cityFilter.appendChild(option);
        });

        // Localities (all initially)
        updateLocalityOptions(filters.localities || []);

        // Categories
        filters.categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = capitalizeFirst(category);
            categoryFilter.appendChild(option);
        });
    }

    function updateLocalityFilter() {
        const selectedCity = cityFilter.value;

        if (selectedCity === 'all') {
            updateLocalityOptions(allLocalities);
        } else {
            // Filter localities by selected city (fetch from API)
            fetchLocalitiesForCity(selectedCity);
        }
    }

    async function fetchLocalitiesForCity(city) {
        try {
            const data = await apiRequest(`/salons?city=${encodeURIComponent(city)}`);
            updateLocalityOptions(data.filters.localities || []);
        } catch (error) {
            console.error('Error fetching localities:', error);
        }
    }

    function updateLocalityOptions(localities) {
        // Clear existing options except "All"
        localityFilter.innerHTML = '<option value="all">All Localities</option>';

        localities.forEach(locality => {
            const option = document.createElement('option');
            option.value = locality;
            option.textContent = locality;
            localityFilter.appendChild(option);
        });
    }

    function applyFilters() {
        const city = cityFilter.value;
        const locality = localityFilter.value;
        const category = categoryFilter.value;
        const search = searchInput.value.toLowerCase().trim();

        let filtered = allSalons;

        if (city !== 'all') {
            filtered = filtered.filter(s => s.city.toLowerCase() === city.toLowerCase());
        }

        if (locality !== 'all') {
            filtered = filtered.filter(s => s.locality.toLowerCase() === locality.toLowerCase());
        }

        if (category !== 'all') {
            filtered = filtered.filter(s =>
                s.categories && s.categories.toLowerCase().includes(category.toLowerCase())
            );
        }

        if (search) {
            filtered = filtered.filter(s =>
                s.name.toLowerCase().includes(search) ||
                s.city.toLowerCase().includes(search) ||
                s.locality.toLowerCase().includes(search)
            );
        }

        displaySalons(filtered);
    }

    function displaySalons(salons) {
        loadingState.style.display = 'none';

        if (salons.length === 0) {
            salonGrid.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        salonGrid.style.display = 'grid';

        salonGrid.innerHTML = salons.map(salon => `
            <div class="glass-card salon-card" onclick="window.location.href='/salon.html?id=${salon.id}'">
                <div class="salon-image" style="background-image: url('${salon.image_url || 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=800'}')">
                    <span class="salon-badge ${getPriceBadgeClass(salon.avg_price_level)}">${salon.avg_price_level || 'Moderate'}</span>
                </div>
                <div class="salon-content">
                    <h3 class="salon-name">${salon.name}</h3>
                    <p class="salon-location">
                        <span>📍</span>
                        <span>${salon.locality}, ${salon.city}</span>
                    </p>
                    <div class="salon-meta">
                        <div class="salon-rating">
                            <span>⭐</span>
                            <span>${salon.rating.toFixed(1)}</span>
                        </div>
                        <div class="salon-services">${salon.service_count} services</div>
                    </div>
                </div>
            </div>
        `).join('');
    }

    function capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    function updateAuthLink() {
        const authLink = document.getElementById('authLink');
        const user = getUser();

        if (user) {
            authLink.textContent = user.name.split(' ')[0];
            authLink.href = user.role === 'admin' ? '/admin.html' :
                user.role === 'salon_owner' ? '/owner.html' : '#';
        }
    }
});

// Global function to clear service filter
function clearServiceFilter() {
    window.location.href = '/salons.html';
}
