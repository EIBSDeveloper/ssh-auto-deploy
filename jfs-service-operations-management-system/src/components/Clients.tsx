import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Building,
  User as UserIcon,
  Phone,
  Mail,
  MapPin,
  FileText,
  DollarSign,
  ChevronRight,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  getClients,
  saveClients,
  getBookings,
  getInvoices,
  getPayments,
  getCompanySettings,
  addAuditLog,
} from '../services/storageService';
import { Client, ClientCategory, ClientStatus, ServiceLocation, ServiceAgreement, CompanySettings } from '../types';

export const Clients: React.FC = () => {
  const [clients, setClients] = useState<Client[]>(getClients());
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'agreements' | 'locations' | 'history' | 'invoices'>('overview');
  const settings: CompanySettings = getCompanySettings();

  // New client form state
  const [newClient, setNewClient] = useState<Partial<Client>>({
    category: 'Company',
    title: 'Mr.',
    firstName: '',
    lastName: '',
    companyName: '',
    contactNumber: '',
    whatsappNumber: '',
    email: '',
    billingAddress: '',
    startDate: new Date().toISOString().split('T')[0],
    status: 'Active',
    remarks: '',
  });

  useEffect(() => {
    const handleUpdate = () => {
      setClients(getClients());
      if (selectedClient) {
        const updated = getClients().find((c) => c.id === selectedClient.id);
        if (updated) setSelectedClient(updated);
      }
    };
    window.addEventListener('jfs_data_updated', handleUpdate);
    return () => window.removeEventListener('jfs_data_updated', handleUpdate);
  }, [selectedClient]);

  const filteredClients = clients.filter((c) => {
    const matchesSearch =
      c.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.companyName && c.companyName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      c.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.contactNumber.includes(searchQuery);

    const matchesCategory = categoryFilter === 'All' || c.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    const id = 'cli-' + Math.random().toString(36).substring(2, 9);
    const client: Client = {
      id,
      category: (newClient.category as ClientCategory) || 'Company',
      title: newClient.title || 'Mr.',
      firstName: newClient.firstName || 'New',
      lastName: newClient.lastName || 'Client',
      companyName: newClient.companyName || '',
      contactNumber: newClient.contactNumber || '+974 0000 0000',
      whatsappNumber: newClient.whatsappNumber || newClient.contactNumber || '+974 0000 0000',
      email: newClient.email || 'client@domain.com',
      billingAddress: newClient.billingAddress || 'Doha, Qatar',
      startDate: newClient.startDate || new Date().toISOString().split('T')[0],
      status: (newClient.status as ClientStatus) || 'Active',
      remarks: newClient.remarks || '',
      locations: [
        {
          id: 'loc-' + Math.random().toString(36).substring(2, 9),
          clientId: id,
          name: 'Main Location',
          apartmentVillaNumber: 'Unit 101',
          buildingName: 'Main Building',
          street: 'Primary Street',
          areaLandmark: 'Central Doha',
          city: 'Doha',
          country: 'Qatar',
          isDefault: true,
        },
      ],
      agreements: [
        {
          id: 'agr-' + Math.random().toString(36).substring(2, 9),
          clientId: id,
          serviceType: 'General Cleaning',
          serviceDescription: 'Standard recurring cleaning service',
          billingMethod: 'Hourly',
          agreedHourlyRate: 70,
          agreedChargePerVisit: 280,
          agreedServiceDurationHours: 4,
          includedEmployeesCount: 2,
          discountPercentage: 0,
          taxPercentage: 0,
          contractStartDate: new Date().toISOString().split('T')[0],
          contractEndDate: '2027-01-01',
          paymentTerms: 'Net 30',
          invoiceFrequency: 'Monthly',
          status: 'Active',
        },
      ],
    };

    const updated = [client, ...clients];
    saveClients(updated);
    addAuditLog('Create Client', `Created client record for ${client.firstName} ${client.lastName}`, 'Client', client.id);
    setShowAddModal(false);
    setSelectedClient(client);
  };

  const deleteClient = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete client ${name}?`)) {
      const updated = clients.filter((c) => c.id !== id);
      saveClients(updated);
      addAuditLog('Delete Client', `Deleted client ${name}`, 'Client', id);
      if (selectedClient?.id === id) setSelectedClient(null);
    }
  };

  return (
    <div className="p-8 space-y-6 bg-slate-50/50 min-h-full">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Client Management</h2>
          <p className="text-sm text-slate-500 mt-0.5">Manage enterprise clients, service locations, and agreements.</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2.5 rounded-xl text-sm shadow-md shadow-blue-500/20 transition-all flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Client</span>
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, company, email, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-700 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex items-center gap-2">
          {['All', 'Company', 'Individual'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                categoryFilter === cat
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content: Split List or Detail View */}
      {selectedClient ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Client Header Profile */}
          <div className="p-6 bg-gradient-to-r from-slate-900 to-blue-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-teal-500 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
                {selectedClient.companyName ? selectedClient.companyName.charAt(0) : selectedClient.firstName.charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="text-xl font-bold">{selectedClient.companyName || `${selectedClient.firstName} ${selectedClient.lastName}`}</h3>
                  <span className="bg-teal-500/20 text-teal-300 border border-teal-500/30 text-xs px-2.5 py-0.5 rounded-full font-semibold">
                    {selectedClient.status}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1">
                  {selectedClient.category} • Client since {selectedClient.startDate} • ID: {selectedClient.id}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedClient(null)}
                className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
              >
                Back to List
              </button>
            </div>
          </div>

          {/* Client Tabs */}
          <div className="flex border-b border-slate-200 px-6 gap-6 bg-slate-50/50">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'agreements', label: `Service Agreements (${selectedClient.agreements.length})` },
              { id: 'locations', label: `Service Locations (${selectedClient.locations.length})` },
              { id: 'history', label: 'Service History' },
              { id: 'invoices', label: 'Invoices & Balance' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 text-sm font-semibold border-b-2 transition-all ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-8">
            {activeTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Contact Information</h4>
                  <div className="space-y-2 text-sm">
                    <p className="flex items-center gap-2 text-slate-700">
                      <UserIcon className="w-4 h-4 text-blue-600" />
                      <span className="font-semibold">
                        {selectedClient.title} {selectedClient.firstName} {selectedClient.lastName}
                      </span>
                    </p>
                    <p className="flex items-center gap-2 text-slate-700">
                      <Phone className="w-4 h-4 text-teal-600" />
                      <span>{selectedClient.contactNumber}</span>
                    </p>
                    <p className="flex items-center gap-2 text-slate-700">
                      <Mail className="w-4 h-4 text-indigo-600" />
                      <span>{selectedClient.email}</span>
                    </p>
                  </div>
                </div>

                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Billing Address</h4>
                  <p className="text-sm text-slate-700 flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                    <span>{selectedClient.billingAddress}</span>
                  </p>
                  <p className="text-xs text-slate-500 mt-2">Default payment terms: Net 30 Days</p>
                </div>

                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Operational Notes</h4>
                  <p className="text-sm text-slate-600">{selectedClient.remarks || 'No special remarks recorded.'}</p>
                </div>
              </div>
            )}

            {activeTab === 'agreements' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-base font-bold text-slate-900">Active Service Agreements</h4>
                  <button className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl">
                    Add Agreement
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedClient.agreements.map((agr) => (
                    <div key={agr.id} className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3">
                      <div className="flex items-center justify-between">
                        <h5 className="font-bold text-slate-900 text-sm">{agr.serviceType}</h5>
                        <span className="bg-emerald-50 text-emerald-700 text-xs px-2.5 py-0.5 rounded-md font-semibold">
                          {agr.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{agr.serviceDescription}</p>
                      <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-100">
                        <div>
                          <span className="text-slate-400">Billing Method:</span>
                          <p className="font-semibold text-slate-800">{agr.billingMethod}</p>
                        </div>
                        <div>
                          <span className="text-slate-400">Agreed Charge:</span>
                          <p className="font-semibold text-slate-800">
                            {settings.currency} {agr.agreedChargePerVisit} / visit
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'locations' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-base font-bold text-slate-900">Registered Service Locations</h4>
                  <button className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl">
                    Add Location
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedClient.locations.map((loc) => (
                    <div key={loc.id} className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <h5 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-blue-600" />
                          <span>{loc.name}</span>
                        </h5>
                        {loc.isDefault && (
                          <span className="bg-blue-50 text-blue-700 text-[10px] px-2 py-0.5 rounded-md font-semibold">
                            Primary
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        {loc.apartmentVillaNumber}, {loc.buildingName}, {loc.street}, {loc.areaLandmark}, {loc.city}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'history' && (
              <div className="text-center py-12 text-slate-400 text-sm">
                Service history records are linked via Service Bookings module.
              </div>
            )}

            {activeTab === 'invoices' && (
              <div className="text-center py-12 text-slate-400 text-sm">
                Invoices and account statements for this client can be generated via the Invoices module.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Clients Table */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/75 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-3 px-6">Client Name / Company</th>
                  <th className="py-3 px-6">Category</th>
                  <th className="py-3 px-6">Contact Number</th>
                  <th className="py-3 px-6">Email Address</th>
                  <th className="py-3 px-6">Locations</th>
                  <th className="py-3 px-6">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {filteredClients.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 text-xs">
                      No clients found matching your search.
                    </td>
                  </tr>
                ) : (
                  filteredClients.map((client) => (
                    <tr key={client.id} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 font-bold flex items-center justify-center shrink-0">
                            {client.companyName ? client.companyName.charAt(0) : client.firstName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                              {client.companyName || `${client.firstName} ${client.lastName}`}
                            </p>
                            <p className="text-xs text-slate-400">
                              {client.companyName ? `${client.firstName} ${client.lastName}` : client.id}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="bg-slate-100 text-slate-700 text-xs px-2.5 py-1 rounded-md font-medium">
                          {client.category}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-medium text-slate-800">{client.contactNumber}</td>
                      <td className="py-4 px-6 text-slate-600">{client.email}</td>
                      <td className="py-4 px-6 font-semibold text-slate-900">{client.locations.length} Locations</td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                            client.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              client.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          {client.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedClient(client)}
                            className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                            title="View Client Profile"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteClient(client.id, client.companyName || client.firstName)}
                            className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors"
                            title="Delete Client"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Client Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Add New Client</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Category</label>
                  <select
                    value={newClient.category}
                    onChange={(e) => setNewClient({ ...newClient, category: e.target.value as ClientCategory })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  >
                    <option value="Company">Company</option>
                    <option value="Individual">Individual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Company Name (if any)</label>
                  <input
                    type="text"
                    placeholder="e.g. Al-Thani Group"
                    value={newClient.companyName}
                    onChange={(e) => setNewClient({ ...newClient, companyName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">First Name</label>
                  <input
                    type="text"
                    required
                    placeholder="First name"
                    value={newClient.firstName}
                    onChange={(e) => setNewClient({ ...newClient, firstName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Last Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Last name"
                    value={newClient.lastName}
                    onChange={(e) => setNewClient({ ...newClient, lastName: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Contact Number</label>
                  <input
                    type="text"
                    required
                    placeholder="+974 ..."
                    value={newClient.contactNumber}
                    onChange={(e) => setNewClient({ ...newClient, contactNumber: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="client@domain.qa"
                    value={newClient.email}
                    onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Billing Address</label>
                <input
                  type="text"
                  required
                  placeholder="Street, Building, City"
                  value={newClient.billingAddress}
                  onChange={(e) => setNewClient({ ...newClient, billingAddress: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 uppercase mb-1">Operational Remarks</label>
                <textarea
                  rows={2}
                  placeholder="Special instructions or notes..."
                  value={newClient.remarks}
                  onChange={(e) => setNewClient({ ...newClient, remarks: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-xl text-sm font-medium shadow-md shadow-blue-500/20 transition-all"
                >
                  Save Client
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
