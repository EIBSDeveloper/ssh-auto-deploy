import { useMemo, useState } from "react";
import DynamicTable from "../../components/DynamicTable";
import Toolbar from "../../components/Toolbar";
import Button from "../../components/Buttons";
import IconPlus from "../../components/Icon/IconPlus";
import IconPencil from "../../components/Icon/IconPencil";
import IconTrashLines from "../../components/Icon/IconTrashLines";
import AddCategoryPanel from "../../offcanvas/settings/category/AddCategory";
import ConfirmationModal from "../../components/ConfirmationModal";
import clsx from "clsx";
import Switch from "../../components/Switch"; 
import IconPencilPaper from "../../components/Icon/IconPencilPaper";
import AddEditOrderActionPanel from "../../offcanvas/settings/order/OrderAction";

type OrderAction = {
  id: string;
  name: string;
  description: string;
  value: string;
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


const INITIAL_DATA: OrderAction[] = [
  {
    id: "1",
    name: "Send Order Details",
    description: "Send order details to customer",
    value: "send_order_details",
    status: false
  },
];

const OrderActionPage = () => {
  const [data, setData] = useState<OrderAction[]>(INITIAL_DATA);

  const [openAdd, setOpenAdd] = useState(false);
  const [editData, setEditData] = useState<OrderAction | null>(null);

  const [deleteItem, setDeleteItem] = useState<OrderAction | null>(null);

  // Toggle status
  const toggleStatus = (id: string) => {
    setData((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, status: !c.status } : c
      )
    );
  };

  const columns = useMemo(
    () => [
      {
        accessor: "name",
        title: "Order Action",
        render: (row: OrderAction) => (
          <span className="font-medium">{row.name}</span>
        ),
      },
      {
        accessor: "description",
        title: "Description",
      },
      {
        accessor: "status",
        title: "Status",
        render: (row: OrderAction) => (
          <Switch
            checked={row.status}
            onChange={() => toggleStatus(row.id)}
          />
        ),
      },
      {
        accessor: "actions",
        title: "Actions",
        render: (row: OrderAction) => (
          <div className="flex gap-2 justify-end">
            <button
              style={iconBtn}
              onClick={() => setEditData(row)}
            >
              <IconPencilPaper />
            </button>

            <button
              style={iconBtn}
              onClick={() => setDeleteItem(row)}
            >
              <IconTrashLines className="text-red-600" />
            </button>
          </div>
        ),
      },
    ],
    []
  );

  const confirmDelete = () => {
    if (!deleteItem) return;
    setData((prev) => prev.filter((x) => x.id !== deleteItem.id));
    setDeleteItem(null);
  };

  return (
    <div className="space-y-5">

      {/* Toolbar */}
      <Toolbar
        search={{
          value: "",
          onChange: () => {},
          placeholder: "Search order action...",
        }}
        action={
          <Button
            size="sm"
            type="button"
            variant="primary"
            leftIcon={<IconPlus />}
            onClick={() => setOpenAdd(true)}
          >
            Add Order Action
          </Button>
        }
      />

      {/* Table */}
      <DynamicTable data={data} columns={columns} height={500} />

      {/* Add/Edit Panel */}
      <AddEditOrderActionPanel
        open={openAdd || !!editData}
        setOpen={(v) => {
          setOpenAdd(v);
          if (!v) setEditData(null);
        }}
        editData={editData}
      />

      {/* Delete */}
      <ConfirmationModal
        isOpen={!!deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={confirmDelete}
        type="danger"
        title="Delete Order Action"
        message={
          deleteItem && (
            <span>
              Delete <b>{deleteItem.name}</b> ?
            </span>
          )
        }
        confirmText="Delete"
      />
    </div>
  );
};

export default OrderActionPage;