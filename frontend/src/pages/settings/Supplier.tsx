import DataTables from "../../components/DataTables";
import Dropdown from "../../components/Dropdown";
import IconHorizontalDots from "../../components/Icon/IconHorizontalDots";
import IconPencil from "../../components/Icon/IconPencil";
import IconTrashLines from "../../components/Icon/IconTrashLines";
import { useRef } from "react";
import { useDispatch } from "react-redux";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/Buttons";
import IconPlus from "../../components/Icon/IconPlus";
import DeleteModal from "../../modals/settings/DeleteModal";
import CustomSwitch from "../../components/CustomSwitch";
import AddSupplier from "../../modals/settings/supplier/AddSupplier";
import EditSupplier from "../../modals/settings/supplier/EditSupplier";
import api from '../../api/axios';
import { toast } from 'react-toastify';


interface Supplier {
    id: number;
    name: string;
    mobile: number;
    description: string;
    status: number; // 0=active, 1=inactive, 2=deleted
}
function Supplier(){

    const [supplier, setSupplier] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [editData, setEditData] = useState<Supplier | null>(null);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteRow, setDeleteRow] = useState<Supplier | null>(null);

    // Fetch EventType from API
    const fetchSupplier = async () => {
        setLoading(true);
        try {
            const response = await api.get('/supplier/list');
            if (response.data.status === 200) {
                setSupplier(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching Supplier:', error);
            toast.error('Failed to fetch Supplier');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSupplier();
    }, []);

    const handleSave = async (data: any) => {
        try {
            const response = await api.post('/supplier/add', {
                name: data.name,
                number: data.number,
                description: data.description
            });

            if (response.data.status === 200) {
                toast.success('Supplier created successfully');
                fetchSupplier(); // Refresh list
                return true;
            }
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to create Supplier';
            toast.error(errorMsg);
            return false;
        }
    };

    const handleUpdate = async (id: number, data: any) => {
        try {
            const response = await api.put('/supplier/update', {
                id: id,
                name: data.name,
                number: data.number,
                description: data.description
            });

            if (response.data.status === 200) {
                toast.success('Supplier updated successfully');
                fetchSupplier(); // Refresh list
                return true;
            }
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to update Supplier';
            toast.error(errorMsg);
            return false;
        }
    };

    const handleDelete = async () => {
        if (!deleteRow) return;

        try {
            const response = await api.delete(`/supplier/delete/${deleteRow.id}`);

            if (response.data.status === true) {
                toast.success('Supplier deleted successfully');
                fetchSupplier(); // Refresh list
                setDeleteOpen(false);
                setDeleteRow(null);
            }
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Failed to delete Supplier';
            toast.error(errorMsg);
        }
    };

    // In your Department.tsx, add console logs to debug
    const handleToggleStatus = async (id: number, checked: boolean) => {
        const newStatus = checked ? 0 : 1;

        try {
            const response = await api.put(`/supplier/status/${id}`, {
                status: newStatus
            });



            if (response.data.status === true) {
                toast.success('Status updated successfully');
                fetchSupplier(); // Refresh list
            }
        } catch (error: any) {
            console.error('Error updating status:', error);
            const errorMsg = error.response?.data?.message || 'Failed to update status';
            toast.error(errorMsg);
            fetchSupplier(); // Refresh to revert the optimistic update
        }
    };


   const eventColumns = [
        {
            accessor: 'name',
            title: 'Name',
            render: (row: Supplier) => (
                <div className="flex items-center gap-3">
                    <div className="font-semibold text-sm">{row.name}</div>
                </div>
            ),
        },
         {
            accessor: 'number',
            title: 'Number',
            render: (row: Supplier) => (
                <div className="flex items-center gap-3">
                    <div className="font-semibold text-sm">{row.mobile}</div>
                </div>
            ),
        },
        {
            accessor: 'description',
            title: 'Description',
            render: (row: Supplier) => (
                <div className="flex items-center gap-3">
                    <div className="font-semibold text-sm">{row.description || '-'}</div>
                </div>
            ),
        },
        {
            accessor: "status",
            title: "Status",
            render: (row: Supplier) => {
                return (
                    <CustomSwitch
                        key={row.id}
                        id={`switch-${row.id}`}
                        checked={row.status === 0} // Make sure this is boolean
                        onChange={(checked) => handleToggleStatus(row.id, checked)}
                    />
                );
            },
        },
        {
            accessor: 'actions',
            title: 'Actions',
            render: (row: Supplier) => (
                <Dropdown
                    btnClassName="cursor-pointer"
                    placement="bottom-start"
                    button={<IconHorizontalDots />}
                >
                    <ul className="text-dark dark:text-white-dark !py-0 font-semibold dark:text-white-light/90">
                        <li
                            className="hover:bg-primary hover:text-white cursor-pointer"
                            onMouseDown={(e) => {
                                e.preventDefault();
                                setEditData(row);
                                setEditOpen(true);
                            }}
                        >
                            <div className="flex gap-4 items-center px-3 py-2">
                                <IconPencil />
                                <span className="text-base fw-semibold">Edit</span>
                            </div>
                        </li>
                        <li
                            className="hover:bg-danger hover:text-white cursor-pointer"
                            onMouseDown={(e) => {
                                e.preventDefault();
                                setDeleteRow(row);
                                setDeleteOpen(true);
                            }}
                        >
                            <div className="flex gap-4 items-center px-3 py-2">
                                <IconTrashLines />
                                <span className="text-base fw-semibold">Delete</span>
                            </div>
                        </li>
                    </ul>
                </Dropdown>
            ),
        }
    ];






    return(
        <>
            <div className="flex items-center justify-between">
                <ul className="flex space-x-2 items-center">
                    <li>
                        <Link to="/Supplier" className="text-primary text-lg hover:underline">
                            Supplier
                        </Link>
                    </li>
                    <li className="before:content-['/'] ml-2">
                        <span>Settings</span>
                    </li>
                </ul>
                <Button
                    icon={<IconPlus />}
                    iconPosition="left"
                    onClick={() => setOpen(true)}
                >
                    Add Supplier
                </Button>
            </div>
            <div className="pt-4">
                <div className="p-4 rounded-xl shadow-md bg-white w-full max-w-full overflow-hidden">
                    <div className="grid grid-cols-12">
                        <div className="col-span-12">
                             {loading ? (
                                <div className="text-center py-4">Loading...</div>
                            ) : (
                                <DataTables
                                    data={supplier}
                                    columns={eventColumns}
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>


            <AddSupplier
                open={open}
                onClose={() => setOpen(false)}
                onSave={handleSave}
            />

            <EditSupplier
                open={editOpen}
                  onClose={() => {
                    setEditOpen(false);
                    setEditData(null);
                }}
                onSave={handleUpdate}
                data={editData}
            />

            <DeleteModal
                open={deleteOpen}
                title="Delete Supplier"
                message={`Are you sure you want to delete ${deleteRow?.name}?`}
                onClose={() => {
                    setDeleteOpen(false);
                    setDeleteRow(null);
                }}
                 onConfirm={handleDelete}
            />


        </>
    )
}

export default Supplier;
