import { useMemo, useState } from "react";
import DynamicTable from "../../components/DynamicTable";
import Toolbar from "../../components/Toolbar";
import Button from "../../components/Buttons";
import IconPlus from "../../components/Icon/IconPlus";
import IconPencil from "../../components/Icon/IconPencil";
import IconTrashLines from "../../components/Icon/IconTrashLines";
import AddTypePanel from "../../offcanvas/settings/product_type/AddType";
import ConfirmationModal from "../../components/ConfirmationModal";
import clsx from "clsx";
import Switch from "../../components/Switch"; 
import IconPencilPaper from "../../components/Icon/IconPencilPaper";

type Type = {
  id: string;
  name: string;
  description: string;
  status: boolean;
};

const COLORS = {
  cream: "#FBF6ED",
  card: "#FFFFFF",
  line: "#ECE2D2",
  ink: "#3B2F28",
  sub: "#9C8C7C",
  burgundy: "#7A2E1D",
  gold: "#C9974A",
  goldSoft: "#F6E9D2",
};

const iconBtn: React.CSSProperties = {
  width:32, height:32, borderRadius:8, border:`1px solid ${COLORS.line}`,
  background:"#fff", color:COLORS.ink, display:"flex", alignItems:"center",
  justifyContent:"center", cursor:"pointer",
};
const INITIAL_TYPES: Type[] = [
  {
    id: "1",
    name: "Simple",
    description: "Single product and its description",
    status: true,
  },
  {
    id: "2",
    name: "Variable",
    description: "Product with customized facilities",
    status: true,
  },
];

const ProductType = () => {
  const [categories, setCategories] = useState<Type[]>(INITIAL_TYPES);

  const [openAdd, setOpenAdd] = useState(false);
  const [editData, setEditData] = useState<Type | null>(null);

  const [deleteItem, setDeleteItem] = useState<Type | null>(null);

  // Toggle status
  const toggleStatus = (id: string) => {
    setCategories((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, status: !c.status } : c
      )
    );
  };

  // Delete
  const confirmDelete = () => {
    if (!deleteItem) return;
    setCategories((prev) => prev.filter((c) => c.id !== deleteItem.id));
  };

  const columns = useMemo(
    () => [
      {
        accessor: "name",
        title: "Type Name",
        sortable:true,
        render: (row: Type) => (
          <span className="font-medium text-slate-800">{row.name}</span>
        ),
      },
      {
        accessor: "description",
        title: "Description",
      },
      {
        accessor: "status",
        title: "Status",
        render: (row: Type) => (
          <Switch
            checked={row.status}
            onChange={() => toggleStatus(row.id)}
          />
        ),
      },
      {
        accessor: "actions",
        title: "Actions",
        render: (row: Type) => (
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => setEditData(row)}
              style={iconBtn}
            >
              <IconPencilPaper />
            </button>

            <button
              onClick={() => setDeleteItem(row)}
              style={iconBtn}
            >
              <IconTrashLines className="text-red-700"/>
            </button>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-5">

      {/* Toolbar */}
      <Toolbar
        search={{
          value: "",
          onChange: () => {},
          placeholder: "Search Type...",
        }}
        action={
          <Button
            size="sm"
            type="button"
            variant="primary"
            leftIcon={<IconPlus />}
            onClick={() => setOpenAdd(true)}
          >
            Add Type
          </Button>
        }
      />

      {/* Table */}
      <DynamicTable data={categories} columns={columns} height={500} />

      {/* Add / Edit Offcanvas */}
      <AddTypePanel
        open={openAdd || !!editData}
        setOpen={(v: boolean) => {
          setOpenAdd(v);
          if (!v) setEditData(null);
        }}
        editData={editData}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={!!deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={confirmDelete}
        type="danger"
        title="Delete Type"
        message={
          deleteItem && (
            <div className="flex items-center justify-center gap-2">
              
              <span>
                Are you sure you want to delete this Type{" "}
                <b>"{deleteItem.name}"</b>?
              </span>
            </div>
          )
        }
        confirmText="Delete"
      />
    </div>
  );
};

export default ProductType;