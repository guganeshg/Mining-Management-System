
const API_BASE_URL = "http://127.0.0.1:8000/api";

const SMOMSAPI = {

    // WORKERS API
    async getWorkers() {
        const response = await fetch(`${API_BASE_URL}/workers/`);
        if (!response.ok) throw new Error("Unable to load workers");
        return await response.json();
    },

    async addWorker(data) {
        const response = await fetch(`${API_BASE_URL}/workers/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error("Unable to add worker");
        return await response.json();
    },

    async updateWorker(id, data) {
        const response = await fetch(`${API_BASE_URL}/workers/${id}/`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error("Unable to update worker");
        return await response.json();
    },

    async deleteWorker(id) {
        const response = await fetch(`${API_BASE_URL}/workers/${id}/`, {
            method: "DELETE"
        });
        if (!response.ok) throw new Error("Unable to delete worker");
    },

    // EQUIPMENT API
    async getEquipment() {
        const response = await fetch(`${API_BASE_URL}/equipment/`);
        if (!response.ok) throw new Error("Unable to load equipment");
        return await response.json();
    },

    async addEquipment(data) {
        const response = await fetch(`${API_BASE_URL}/equipment/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error("Unable to add equipment");
        return await response.json();
    },

    async updateEquipment(id, data) {
        const response = await fetch(`${API_BASE_URL}/equipment/${id}/`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error("Unable to update equipment");
        return await response.json();
    },

    async deleteEquipment(id) {
        const response = await fetch(`${API_BASE_URL}/equipment/${id}/`, {
            method: "DELETE"
        });
        if (!response.ok) throw new Error("Unable to delete equipment");
    },

    // MINING OPERATIONS API
    async getOperations() {
        const response = await fetch(`${API_BASE_URL}/operations/`);
        if (!response.ok) throw new Error("Unable to load operations");
        return await response.json();
    },

    async addOperation(data) {
        const response = await fetch(`${API_BASE_URL}/operations/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error("Unable to add operation");
        return await response.json();
    },

    async updateOperation(id, data) {
        const response = await fetch(`${API_BASE_URL}/operations/${id}/`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error("Unable to update operation");
        return await response.json();
    },

    async deleteOperation(id) {
        const response = await fetch(`${API_BASE_URL}/operations/${id}/`, {
            method: "DELETE"
        });
        if (!response.ok) throw new Error("Unable to delete operation");
    },

    // PRODUCTION API
    async getProduction() {
        const response = await fetch(`${API_BASE_URL}/production/`);
        if (!response.ok) throw new Error("Unable to load production");
        return await response.json();
    },

    async addProduction(data) {
        const response = await fetch(`${API_BASE_URL}/production/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(JSON.stringify(errorData));
        }

        return await response.json();
    },

    async updateProduction(id, data) {
        const response = await fetch(`${API_BASE_URL}/production/${id}/`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(JSON.stringify(errorData));
        }

        return await response.json();
    },

    async deleteProduction(id) {
        const response = await fetch(`${API_BASE_URL}/production/${id}/`, {
            method: "DELETE"
        });

        if (!response.ok) throw new Error("Unable to delete production");
    },

    // SAFETY MANAGEMENT API
    async getSafety() {
        const response = await fetch(`${API_BASE_URL}/safety/`);
        if (!response.ok) throw new Error("Unable to load safety records");
        return await response.json();
    },

    async addSafety(data) {
        const response = await fetch(`${API_BASE_URL}/safety/`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(JSON.stringify(errorData));
        }

        return await response.json();
    },

    async updateSafety(id, data) {
        const response = await fetch(`${API_BASE_URL}/safety/${id}/`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(JSON.stringify(errorData));
        }

        return await response.json();
    },

    async deleteSafety(id) {
        const response = await fetch(`${API_BASE_URL}/safety/${id}/`, {
            method: "DELETE"
        });

        if (!response.ok) throw new Error("Unable to delete safety record");
    }

};

// MAKE API AVAILABLE TO ALL FRONTEND MODULES
window.SMOMSAPI = SMOMSAPI;
