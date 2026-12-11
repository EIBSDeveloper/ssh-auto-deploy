import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import IconCircleCheck from "../components/Icon/IconCircleCheck";
import IconPlus from "../components/Icon/IconPlus";
import IconTrashLines from "../components/Icon/IconTrashLines";
import IconArrowLeft from "../components/Icon/IconArrowLeft";
import IconUser from "../components/Icon/IconUser";
import IconPhone from "../components/Icon/IconPhone";
import IconMail from "../components/Icon/IconMail";
import IconMapPin from "../components/Icon/IconMapPin";
import IconShoppingBag from "../components/Icon/IconShoppingBag";
import IconCreditCard from "../components/Icon/IconCreditCard";
import IconSearch from "../components/Icon/IconSearch";
import IconTag from "../components/Icon/IconTag";
import IconSparkles from "../components/Icon/IconSparkles";
import IconWhatsapp from "../components/Icon/IconWhatsapp";
import IconInstagram from "../components/Icon/IconInstagram";
import IconGlobe from "../components/Icon/IconGlobe";
import IconCalendar from "../components/Icon/IconCalendar";
import { productApi } from "../api/productApi";
import { orderApi } from "../api/orderApi";
import { addonApi } from "../api/addonApi";
import { orderStatusApi } from "../api/orderStatusApi";
import { paymentStatusApi } from "../api/paymentStatusApi";

interface ProductAddon {
  id: string;
  name: string;
  price: number;
  dbId?: number;
}

const CHAIN_TYPE_OPTIONS = [
  { label: "Select an option", value: "", price: 0 },
  { label: "Rope (Free)", value: "Rope (Free)", price: 0 },
  { label: "Back Chain (+₹50.00)", value: "Back Chain (+₹50.00)", price: 50 },
  { label: "Gold-Plated Back Chain (+₹100.00)", value: "Gold-Plated Back Chain (+₹100.00)", price: 100 },
  { label: "Adjustable Thread (Free)", value: "Adjustable Thread (Free)", price: 0 },
];

interface ConfiguredItem {
  productId: number | string;
  parentProductId?: number | string;
  selectedVariantId?: number | string;
  selectedVariantColor?: string;
  productName: string;
  price: number;
  qty: number;
  stock: number;
  imageUrl?: string;
  sku?: string;
  chainType?: string;
  chainPrice?: number;
  chainQty?: number;
  addons: ProductAddon[];
}

export default function OrderPlacement() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [catalogSearch, setCatalogSearch] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [selectedProductType, setSelectedProductType] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");

  // Dynamic Saved Add-ons from Database
  const [savedAddons, setSavedAddons] = useState<any[]>([]);

  // Selected items configured for this order
  const [selectedItems, setSelectedItems] = useState<ConfiguredItem[]>([]);

  // Chain Type Options State (with standard presets and dynamic user-created options)
  const [chainOptions, setChainOptions] = useState([
    { label: "Select an option", value: "", price: 0 },
    { label: "Rope (Free)", value: "Rope (Free)", price: 0 },
    { label: "Back Chain (+₹50.00)", value: "Back Chain (+₹50.00)", price: 50 },
    { label: "Gold-Plated Back Chain (+₹100.00)", value: "Gold-Plated Back Chain (+₹100.00)", price: 100 },
    { label: "Adjustable Thread (Free)", value: "Adjustable Thread (Free)", price: 0 },
  ]);

  const [deliveryMode, setDeliveryMode] = useState<"normal" | "speed">("normal");
  const [shippingCharge, setShippingCharge] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  const [paymentStatus, setPaymentStatus] = useState<string>("Paid");
  const [orderStatus, setOrderStatus] = useState<string>("Processing");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Editable Patron Credentials State
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone1, setCustomerPhone1] = useState<string>("");
  const [customerPhone2, setCustomerPhone2] = useState<string>("");
  const [customerEmail, setCustomerEmail] = useState<string>("");
  const [shippingPincode, setShippingPincode] = useState<string>("");
  const [shippingAddress, setShippingAddress] = useState<string>("");

  const [orderStatuses, setOrderStatuses] = useState<any[]>([]);
  const [paymentStatuses, setPaymentStatuses] = useState<any[]>([]);

  const channelKey = (order?.channel || "whatsapp").toLowerCase();
  const channelLabel =
    channelKey === "whatsapp"
      ? "WhatsApp"
      : channelKey === "instagram"
        ? "Instagram"
        : "Website";

  const isEditMode = useMemo(() => {
    return Boolean(order && (order.status !== 'Pending' || order.order_no));
  }, [order]);

  useEffect(() => {
    if (order) {
      if (isEditMode) {
        window.dispatchEvent(new CustomEvent('setPageTitle', { detail: 'Edit Order' }));
      } else {
        window.dispatchEvent(new CustomEvent('setPageTitle', { detail: 'Confirm & Place Order' }));
      }
    }
    return () => {
      window.dispatchEvent(new CustomEvent('setPageTitle', { detail: null }));
    };
  }, [order, isEditMode]);

  // Fetch all saved dynamic add-ons from DB
  const fetchSavedAddons = async () => {
    try {
      const res = await addonApi.getAddons();
      if (res.success && Array.isArray(res.data)) {
        setSavedAddons(res.data);
      }
    } catch (e) {
      console.error("Failed to load saved addons:", e);
    }
  };

  // Load Order, Products, Saved Add-ons, and Statuses
  useEffect(() => {
    const initData = async () => {
      if (!id) return;
      try {
        setLoading(true);

        const [orderRes, productsRes, addonsRes, orderStatusRes, paymentStatusRes] =
          await Promise.allSettled([
            orderApi.getOrderById(id),
            productApi.getAllProducts(),
            addonApi.getAddons(),
            orderStatusApi.getAll(),
            paymentStatusApi.getAll(),
          ]);

        let currentOrder: any = null;
        if (orderRes.status === "fulfilled" && orderRes.value?.success) {
          currentOrder = orderRes.value.data;
          setOrder(currentOrder);
        } else {
          Swal.fire({
            icon: "error",
            title: "Order not found",
            text: "Could not retrieve the requested order.",
          });
          navigate("/manage_order");
          return;
        }

        const chKey = (currentOrder?.channel || "whatsapp").toLowerCase();

        let rawProds: any[] = [];
        if (productsRes.status === "fulfilled" && productsRes.value?.success) {
          rawProds = (productsRes.value.data || []).map((p: any) => {
            const chStock =
              chKey === "whatsapp"
                ? Number(p.wa_qty) || 0
                : chKey === "instagram"
                  ? Number(p.ig_qty) || 0
                  : Number(p.web_qty) || 0;

            const isVariable = p.type === "variable" || (p.variants && p.variants.length > 0);
            const mappedVariants = (p.variants || []).map((v: any) => {
              const vStock =
                chKey === "whatsapp"
                  ? Number(v.wa_qty) || 0
                  : chKey === "instagram"
                    ? Number(v.ig_qty) || 0
                    : Number(v.web_qty) || 0;
              return {
                ...v,
                channelStock: vStock,
                price: Number(v.price) || Number(p.price) || 0,
                color: v.color || v.name,
              };
            });

            return {
              ...p,
              price: Number(p.price) || 0,
              channelStock: chStock,
              sku: p.sku || p.product_code || `SH-${p.id}`,
              productType: isVariable ? "variable" : "single",
              variants: mappedVariants,
            };
          });
          setProducts(rawProds);
        }

        if (addonsRes.status === "fulfilled" && addonsRes.value?.success) {
          setSavedAddons(addonsRes.value.data || []);
        }

        if (orderStatusRes.status === "fulfilled" && orderStatusRes.value?.success) {
          const active = (orderStatusRes.value.data || []).filter(
            (s: any) => s.status !== false
          );
          setOrderStatuses(active);
        }

        if (paymentStatusRes.status === "fulfilled" && paymentStatusRes.value?.success) {
          const active = (paymentStatusRes.value.data || []).filter(
            (s: any) => s.status !== false
          );
          setPaymentStatuses(active);
        }

        // Initialize Selected Items
        const initialSelected: ConfiguredItem[] = [];

        if (Array.isArray(currentOrder?.items) && currentOrder.items.length > 0) {
          currentOrder.items.forEach((it: any) => {
            const matched = rawProds.find((p) => p.id === it.product_id || (p.variants && p.variants.some((v: any) => v.id === it.product_id)));
            const matchedVariant = matched?.variants?.find((v: any) => v.id === it.product_id);
            const stock = matchedVariant ? matchedVariant.channelStock : (matched ? matched.channelStock : 0);
            const existingChainType = it.chain_type || "Rope (Free)";

            initialSelected.push({
              productId: it.product_id,
              parentProductId: matched?.id,
              selectedVariantId: matchedVariant ? matchedVariant.id : undefined,
              selectedVariantColor: matchedVariant ? (matchedVariant.color || matchedVariant.name) : undefined,
              productName: it.product_name || matchedVariant?.name || matched?.name || "Product",
              price: Number(it.price) || matchedVariant?.price || matched?.price || 0,
              qty: Math.min(Number(it.qty) || 1, Math.max(1, stock)),
              stock: stock,
              imageUrl: matchedVariant?.image_url || matched?.image_url,
              sku: matchedVariant?.sku || matched?.sku,
              chainType: existingChainType,
              chainPrice: 0,
              chainQty: 1,
              addons: Array.isArray(it.addons)
                ? it.addons.map((a: any, idx: number) => ({
                  id: a.id || `addon-${idx}-${Date.now()}`,
                  name: a.name || "",
                  price: Number(a.price) || 0,
                }))
                : [],
            });
          });
        } else if (currentOrder?.product_id) {
          const matched = rawProds.find((p) => p.id === currentOrder.product_id || (p.variants && p.variants.some((v: any) => v.id === currentOrder.product_id)));
          const matchedVariant = matched?.variants?.find((v: any) => v.id === currentOrder.product_id);
          if (matched) {
            initialSelected.push({
              productId: currentOrder.product_id,
              parentProductId: matched.id,
              selectedVariantId: matchedVariant ? matchedVariant.id : undefined,
              selectedVariantColor: matchedVariant ? (matchedVariant.color || matchedVariant.name) : undefined,
              productName: currentOrder.product_name || matchedVariant?.name || matched.name,
              price: Number(currentOrder.amount) || matchedVariant?.price || matched.price,
              qty: Math.min(Number(currentOrder.qty) || 1, Math.max(1, matchedVariant ? matchedVariant.channelStock : matched.channelStock)),
              stock: matchedVariant ? matchedVariant.channelStock : matched.channelStock,
              imageUrl: matchedVariant?.image_url || matched.image_url,
              sku: matchedVariant?.sku || matched.sku,
              chainType: "Rope (Free)",
              chainPrice: 0,
              chainQty: 1,
              addons: [],
            });
          }
        }

        setSelectedItems(initialSelected);
        setPaymentStatus(currentOrder?.payment_status || "Paid");
        setOrderStatus(
          currentOrder?.status && currentOrder.status !== "Pending"
            ? currentOrder.status
            : "Confirmed"
        );
        setDeliveryMode(currentOrder?.delivery_mode === "speed" ? "speed" : "normal");
        setShippingCharge(Number(currentOrder?.shipping_fee) || 0);
        setDiscountAmount(Number(currentOrder?.discount) || 0);

        // Initialize Editable Customer Details
        const rawPhones = currentOrder?.customer_phone
          ? currentOrder.customer_phone.split(/[,/]/).map((p: string) => p.trim()).filter(Boolean)
          : [];

        setCustomerName(currentOrder?.customer_name || "");
        setCustomerPhone1(rawPhones[0] || "");
        setCustomerPhone2(rawPhones[1] || "");
        setCustomerEmail(
          currentOrder?.customer_email && currentOrder.customer_email.toLowerCase() !== "n/a"
            ? currentOrder.customer_email
            : ""
        );
        setShippingAddress(currentOrder?.shipping_address || "");

        const pincodeMatch = (currentOrder?.shipping_address || "").match(/\b\d{6}\b/);
        setShippingPincode(currentOrder?.shipping_pincode || (pincodeMatch ? pincodeMatch[0] : ""));
      } catch (err) {
        console.error("Error initializing order placement:", err);
      } finally {
        setLoading(false);
      }
    };

    initData();
  }, [id, navigate]);

  // Toggle selection from catalog
  const handleToggleProduct = (product: any) => {
    const isSelected = selectedItems.some(
      (i) =>
        i.productId === product.id ||
        i.parentProductId === product.id ||
        (product.variants && product.variants.some((v: any) => v.id === i.productId))
    );

    if (isSelected) {
      // Remove
      setSelectedItems((prev) =>
        prev.filter(
          (i) =>
            i.productId !== product.id &&
            i.parentProductId !== product.id &&
            (!product.variants || !product.variants.some((v: any) => v.id === i.productId))
        )
      );
    } else {
      // Check stock
      if (product.channelStock <= 0 && (!product.variants || !product.variants.some((v: any) => v.channelStock > 0))) {
        Swal.fire({
          icon: "warning",
          title: "Product Out of Stock",
          text: `"${product.name}" currently has 0 units in ${channelLabel} stock. Only in-stock products can be selected.`,
          toast: true,
          position: "top-end",
          timer: 3000,
          showConfirmButton: false,
        });
        return;
      }

      const productVariants = product.variants || [];
      const hasVariants = productVariants.length > 0;
      const initialVariant = hasVariants ? productVariants.find((v: any) => v.channelStock > 0) || productVariants[0] : null;

      // Add
      const newItem: ConfiguredItem = {
        productId: initialVariant ? initialVariant.id : product.id,
        parentProductId: product.id,
        selectedVariantId: initialVariant ? initialVariant.id : undefined,
        selectedVariantColor: initialVariant ? (initialVariant.color || initialVariant.name) : undefined,
        productName: initialVariant ? `${product.name} (${initialVariant.color || initialVariant.name})` : product.name,
        price: initialVariant ? Number(initialVariant.price) || product.price : product.price,
        qty: 1,
        stock: initialVariant ? initialVariant.channelStock : product.channelStock,
        imageUrl: (initialVariant && initialVariant.image_url) ? initialVariant.image_url : product.image_url,
        sku: (initialVariant && initialVariant.sku) ? initialVariant.sku : product.sku,
        chainType: "Rope (Free)",
        chainPrice: 0,
        chainQty: 1,
        addons: [],
      };
      setSelectedItems((prev) => [...prev, newItem]);
    }
  };

  // Handle Color / Variant Option Change
  const handleVariantSelect = (currentItem: ConfiguredItem, variantIdStr: string) => {
    const parent = products.find(
      (p) => String(p.id) === String(currentItem.parentProductId || currentItem.productId) || (p.variants && p.variants.some((v: any) => String(v.id) === String(currentItem.productId)))
    );
    if (!parent) return;

    if (!variantIdStr) {
      // Revert to parent / base
      setSelectedItems((prev) =>
        prev.map((item) => {
          if (item.productId === currentItem.productId) {
            return {
              ...item,
              productId: parent.id,
              parentProductId: parent.id,
              selectedVariantId: undefined,
              selectedVariantColor: undefined,
              productName: parent.name,
              price: parent.price,
              stock: parent.channelStock,
              imageUrl: parent.image_url,
              sku: parent.sku,
            };
          }
          return item;
        })
      );
      return;
    }

    const variant = (parent.variants || []).find((v: any) => String(v.id) === String(variantIdStr));
    if (!variant) return;

    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.productId === currentItem.productId) {
          return {
            ...item,
            productId: variant.id,
            parentProductId: parent.id,
            selectedVariantId: variant.id,
            selectedVariantColor: variant.color || variant.name,
            productName: `${parent.name} (${variant.color || variant.name})`,
            price: Number(variant.price) || parent.price,
            stock: variant.channelStock,
            imageUrl: variant.image_url || parent.image_url,
            sku: variant.sku || parent.sku,
          };
        }
        return item;
      })
    );
  };

  // Handle Chain Type Option Change (WooCommerce Add-on)
  const handleChainTypeChange = (productId: number | string, selectedChainLabel: string, overridePrice?: number) => {
    const foundOption = chainOptions.find((o) => o.value === selectedChainLabel);
    const chainPrice = overridePrice !== undefined ? overridePrice : (foundOption ? foundOption.price : 0);

    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.productId === productId) {
          return {
            ...item,
            chainType: selectedChainLabel,
            chainPrice: chainPrice,
            chainQty: 1,
          };
        }
        return item;
      })
    );
  };

  // Handle Chain Option Quantity Change
  const handleChainQtyChange = (productId: number | string, delta: number) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.productId === productId) {
          const currentQty = item.chainQty || 1;
          const newQty = Math.max(1, currentQty + delta);
          return {
            ...item,
            chainQty: newQty,
          };
        }
        return item;
      })
    );
  };

  // Add new dynamic Chain Option via modal
  const handleAddNewChainOption = async (productId?: number | string) => {
    const { value: formValues } = await Swal.fire({
      title: 'Add New Chain Option',
      html:
        '<div class="space-y-3 text-left">' +
        '<label class="text-xs font-bold text-slate-700 block mb-1">Chain Type Name</label>' +
        '<input id="swal-chain-name" class="swal2-input !m-0 !w-full text-xs font-medium" placeholder="e.g. Silver Chain, Box Chain" />' +
        '<label class="text-xs font-bold text-slate-700 block mt-3 mb-1">Additional Price (₹)</label>' +
        '<input id="swal-chain-price" type="number" min="0" class="swal2-input !m-0 !w-full text-xs font-medium" placeholder="0" value="50" />' +
        '</div>',
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Add Chain Option',
      confirmButtonColor: '#7A2E1D',
      cancelButtonText: 'Cancel',
      preConfirm: () => {
        const name = (document.getElementById('swal-chain-name') as HTMLInputElement)?.value;
        const price = Number((document.getElementById('swal-chain-price') as HTMLInputElement)?.value) || 0;
        if (!name || !name.trim()) {
          Swal.showValidationMessage('Please enter a chain type name');
          return false;
        }
        return { name: name.trim(), price };
      }
    });

    if (formValues) {
      const priceTag = formValues.price > 0 ? ` (+₹${formValues.price.toFixed(2)})` : " (Free)";
      const label = `${formValues.name}${priceTag}`;
      const value = label;

      const newOption = {
        label,
        value,
        price: formValues.price,
      };

      setChainOptions((prev) => [...prev, newOption]);

      if (productId) {
        handleChainTypeChange(productId, value, newOption.price);
      }

      Swal.fire({
        icon: 'success',
        title: 'Chain Option Added!',
        text: `"${label}" is now selectable in the dropdown.`,
        timer: 2000,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
      });
    }
  };

  // Quantity Change
  const handleQtyChange = (productId: number | string, delta: number) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.productId === productId) {
          const newQty = item.qty + delta;
          if (newQty < 1) return item;
          if (item.stock > 0 && newQty > item.stock) {
            Swal.fire({
              icon: "warning",
              title: "Stock Limit Reached",
              text: `Only ${item.stock} units available in ${channelLabel} stock.`,
              toast: true,
              position: "top-end",
              timer: 2500,
              showConfirmButton: false,
            });
            return item;
          }
          return { ...item, qty: newQty };
        }
        return item;
      })
    );
  };

  // Add Dynamic Add-on to Product (and optionally attach a saved suggestion)
  const handleAddAddon = async (productId: number | string, name = "", price = 0) => {
    const newAddon: ProductAddon = {
      id: `addon-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name,
      price,
    };

    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.productId === productId) {
          return {
            ...item,
            addons: [...item.addons, newAddon],
          };
        }
        return item;
      })
    );
  };

  // Save add-on to DB when user finishes typing
  const handlePersistAddonToDB = async (productId: number | string, name: string, price: number) => {
    if (!name.trim()) return;
    try {
      await addonApi.createAddon({
        product_id: productId,
        name: name.trim(),
        price: Math.max(0, Number(price) || 0),
      });
      fetchSavedAddons();
    } catch (e) {
      console.error("Failed to auto-save addon:", e);
    }
  };

  // Update Add-on details
  const handleUpdateAddon = (
    productId: number | string,
    addonId: string,
    field: "name" | "price",
    value: any
  ) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.productId === productId) {
          const updatedAddons = item.addons.map((a) => {
            if (a.id === addonId) {
              return {
                ...a,
                [field]: field === "price" ? Math.max(0, Number(value) || 0) : value,
              };
            }
            return a;
          });
          return { ...item, addons: updatedAddons };
        }
        return item;
      })
    );
  };

  // Remove Add-on from Product
  const handleRemoveAddon = (productId: number | string, addonId: string) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.productId === productId) {
          return {
            ...item,
            addons: item.addons.filter((a) => a.id !== addonId),
          };
        }
        return item;
      })
    );
  };

  // Distinct Categories from products list (handling comma-separated / arrays / trim)
  const categories = useMemo(() => {
    const catSet = new Set<string>();
    products.forEach((p) => {
      if (!p.category) return;
      if (Array.isArray(p.category)) {
        p.category.forEach((c: any) => {
          if (typeof c === 'string' && c.trim()) catSet.add(c.trim());
          else if (c && c.name && typeof c.name === 'string' && c.name.trim()) catSet.add(c.name.trim());
        });
      } else if (typeof p.category === 'string') {
        p.category.split(',').forEach((c: string) => {
          if (c.trim()) catSet.add(c.trim());
        });
      }
    });
    return Array.from(catSet).sort((a, b) => a.localeCompare(b));
  }, [products]);

  // Filter Catalog Products
  const filteredCatalog = useMemo(() => {
    return products.filter((p) => {
      // 1. Product Type Filter (Single Product vs Variation Product)
      if (selectedProductType) {
        const isVariable = p.type === 'variable' || (p.variants && p.variants.length > 0);
        const prodType = isVariable ? 'variable' : 'single';
        if (prodType !== selectedProductType) {
          return false;
        }
      }

      // 2. Category Filter (exact or comma-separated match, case-insensitive)
      if (selectedCategory) {
        const target = selectedCategory.trim().toLowerCase();
        const productCat = (p.category || '').toString().toLowerCase();
        const matchesCat = productCat
          .split(',')
          .map((c: string) => c.trim())
          .some((c: string) => c === target || c.includes(target) || target.includes(c));

        if (!matchesCat) {
          return false;
        }
      }

      // 3. In-Stock Filter in order's channel
      if (inStockOnly && p.channelStock <= 0) {
        return false;
      }

      // 4. Search Query
      if (catalogSearch.trim()) {
        const query = catalogSearch.toLowerCase();
        const matchesName = p.name?.toLowerCase().includes(query);
        const matchesSku = p.sku?.toLowerCase().includes(query);
        const matchesPrice = p.price?.toString().includes(query);
        const matchesCategory = p.category?.toLowerCase().includes(query);
        return matchesName || matchesSku || matchesPrice || matchesCategory;
      }
      return true;
    });
  }, [products, catalogSearch, inStockOnly, selectedProductType, selectedCategory]);

  // Patron Credentials Details helper
  const patronDetails = useMemo(() => {
    if (!order) return null;

    const rawPhones = order.customer_phone
      ? order.customer_phone.split(/[,/]/).map((p: string) => p.trim()).filter(Boolean)
      : [];
    const phone1 = rawPhones[0] || null;
    const phone2 = rawPhones[1] || null;

    const rawAddress = (order.shipping_address || "").trim();

    // Extract pincode (6 digit number)
    const pincodeMatch = rawAddress.match(/\b\d{6}\b/);
    const pincode = order.shipping_pincode || (pincodeMatch ? pincodeMatch[0] : null);

    // Try to extract city and state from comma-separated address
    const cleanAddressNoPin = rawAddress.replace(/[-–,]?\s*\b\d{6}\b/g, "").trim();
    const parts = cleanAddressNoPin.split(",").map((p: string) => p.trim()).filter(Boolean);

    let city = order.shipping_city || null;
    let state = order.shipping_state || null;

    if (!city && parts.length >= 2) {
      if (parts.length >= 3) {
        city = parts[parts.length - 2];
        state = parts[parts.length - 1];
      } else if (parts.length === 2) {
        city = parts[0];
        state = parts[1];
      }
    }

    return {
      name: order.customer_name || "Guest Patron",
      phone1,
      phone2,
      email: order.customer_email || null,
      address: rawAddress || "No shipping address provided",
      city,
      state,
      pincode,
      date: order.created_at
        ? new Date(order.created_at).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
        : "Recent",
    };
  }, [order]);

  // Calculations
  const calculations = useMemo(() => {
    let itemsBaseTotal = 0;
    let addonsTotal = 0;
    let totalQty = 0;

    selectedItems.forEach((item) => {
      const itemBase = item.price * item.qty;
      const itemChainTotal = (item.chainPrice || 0) * (item.chainQty || 1);
      itemsBaseTotal += itemBase;
      addonsTotal += itemChainTotal;
      totalQty += item.qty;

      const itemAddons = item.addons.reduce((sum, a) => sum + (Number(a.price) || 0) * item.qty, 0);
      addonsTotal += itemAddons;
    });

    const shippingFee = deliveryMode === "speed" ? Math.max(0, Number(shippingCharge) || 0) : 0;
    const discount = Math.max(0, Number(discountAmount) || 0);
    const subtotalWithAddonsAndShipping = itemsBaseTotal + addonsTotal + shippingFee;
    const grandTotal = Math.max(0, subtotalWithAddonsAndShipping - discount);

    const isEditingExistingOrder = Boolean(order && order.status && order.status.toLowerCase() !== "pending");
    const hasOutOfStock =
      selectedItems.length === 0 ||
      (!isEditingExistingOrder && selectedItems.some((item) => item.stock <= 0 || item.qty > item.stock));

    return {
      itemsBaseTotal,
      addonsTotal,
      shippingFee,
      discount,
      grandTotal,
      totalQty,
      hasOutOfStock,
    };
  }, [selectedItems, deliveryMode, shippingCharge, discountAmount, order]);

  // Confirm Placement API Handler
  const handleConfirmPlacement = async () => {
    if (selectedItems.length === 0) {
      Swal.fire({
        icon: "warning",
        title: "No products selected",
        text: "Please select at least 1 product from the catalog before confirming.",
        toast: true,
        position: "top-end",
        timer: 3000,
        showConfirmButton: false,
      });
      return;
    }

    if (calculations.hasOutOfStock) {
      const outOfStockItems = selectedItems.filter(
        (i) => i.stock <= 0 || i.qty > i.stock
      );
      Swal.fire({
        icon: "error",
        title: `Insufficient ${channelLabel} Stock`,
        text: `"${outOfStockItems[0]?.productName || "Product"}" has ${outOfStockItems[0]?.stock || 0} units in ${channelLabel} stock. Orders can only be confirmed for products with available inventory.`,
        toast: true,
        position: "top-end",
        timer: 4000,
        showConfirmButton: false,
      });
      return;
    }

    setIsSubmitting(true);
    Swal.fire({
      title: "Confirming Order Placement...",
      text: "Deducting channel stock & updating ledger",
      allowOutsideClick: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      // Auto-save all entered addons to database
      for (const item of selectedItems) {
        for (const addon of item.addons) {
          if (addon.name.trim()) {
            await addonApi.createAddon({
              product_id: item.productId,
              name: addon.name.trim(),
              price: Number(addon.price) || 0,
            }).catch(() => { });
          }
        }
      }

      const formattedItems = selectedItems.map((i) => {
        const itemAddonTotal = i.addons.reduce((sum, a) => sum + (Number(a.price) || 0), 0);
        const itemChainTotal = (i.chainPrice || 0) * (i.chainQty || 1);
        const itemLineTotal = (i.price * i.qty) + itemChainTotal + (itemAddonTotal * i.qty);

        return {
          product_id: i.productId,
          product_name: i.productName,
          sku: i.sku,
          chain_type: i.chainType || undefined,
          chain_price: i.chainPrice || 0,
          chain_qty: i.chainQty || 1,
          price: i.price,
          qty: i.qty,
          addons: i.addons.filter(a => a.name.trim()).map((a) => ({ name: a.name.trim(), price: Number(a.price) || 0 })),
          addons_total: itemAddonTotal * i.qty,
          chain_total: itemChainTotal,
          total: itemLineTotal,
        };
      });

      const primaryProduct = selectedItems[0];
      const productSummary = selectedItems
        .map((i) => {
          const chainInfo = i.chainType ? ` [${i.chainType}]` : "";
          const validAddons = i.addons.filter(a => a.name.trim());
          const addonCount = validAddons.length > 0 ? ` (+${validAddons.length} add-ons)` : "";
          return `${i.productName}${chainInfo}${addonCount} (${i.qty})`;
        })
        .join(", ");

      const combinedPhone = [customerPhone1.trim(), customerPhone2.trim()].filter(Boolean).join(", ");

      await orderApi.updateOrder(order.id, {
        customer_name: customerName.trim(),
        customer_phone: combinedPhone,
        customer_email: customerEmail.trim() || "N/A",
        shipping_address: shippingAddress.trim(),
        shipping_pincode: shippingPincode.trim(),
        status: orderStatus,
        payment_status: paymentStatus,
        qty: calculations.totalQty,
        amount: calculations.grandTotal,
        product_id: primaryProduct.productId,
        product_name: productSummary,
        delivery_mode: deliveryMode,
        shipping_fee: calculations.shippingFee,
        discount: calculations.discount,
        items: formattedItems,
      });

      Swal.fire({
        icon: "success",
        title: isEditMode ? "Order Updated Successfully!" : "Order Confirmed & Placed!",
        text: `Order ${order.order_no} has been updated with ${selectedItems.length} product(s).`,
        timer: 2000,
        showConfirmButton: false,
      });

      setTimeout(() => {
        navigate("/manage_order");
      }, 800);
    } catch (e) {
      console.error("Order confirmation error:", e);
      Swal.fire({
        icon: "error",
        title: "Failed to confirm order",
        text: "An error occurred while confirming the order. Please try again.",
        toast: true,
        position: "top-end",
        timer: 3500,
        showConfirmButton: false,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const paymentOptions =
    paymentStatuses.filter((p: any) => p.name?.toLowerCase() !== 'pending').length > 0
      ? paymentStatuses.filter((p: any) => p.name?.toLowerCase() !== 'pending').map((p: any) => p.name)
      : ["Paid", "Unpaid", "Refunded"];

  const orderStatusOptions =
    orderStatuses.length > 0
      ? orderStatuses.map((s: any) => s.name)
      : ["Confirmed", "Processing", "Packed", "Shipped", "Delivered"];

  if (loading) {
    return (
      <div className="min-h-[500px] flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-4 border-amber-500/20 border-t-amber-600 rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-slate-500">
          Loading order details &amp; inventory...
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl border border-slate-200">
        <h3 className="text-lg font-bold text-slate-800">Order Not Found</h3>
        <p className="text-xs text-slate-500 mt-1">
          The requested order does not exist or has been deleted.
        </p>
        <button
          onClick={() => navigate("/manage_order")}
          className="mt-4 px-4 py-2 bg-[#461901] text-amber-300 rounded-xl text-xs font-bold hover:bg-rose-950 transition"
        >
          Return to Orders
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* ── Top Header & Navigation Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-[#ECE2D2] dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => navigate("/manage_order")}
            className="p-2.5 rounded-xl border border-[#ECE2D2] dark:border-slate-700 bg-[#FBF6ED] dark:bg-slate-800 text-[#461901] dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-slate-700 transition cursor-pointer"
            title="Back to Orders"
          >
            <IconArrowLeft />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-black text-[#461901] dark:text-amber-200 tracking-tight">
                {isEditMode ? "Edit Order" : "Confirm & Place Order"}
              </h1>
              <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-amber-100/70 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                {order.order_no}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isEditMode
                ? "Modify patron credentials, catalog items, add-ons, shipping details, and update order."
                : "Select items from catalog, attach custom add-ons, and synchronize live channel stock."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            onClick={() => navigate("/manage_order")}
            className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirmPlacement}
            disabled={isSubmitting || selectedItems.length === 0 || calculations.hasOutOfStock}
            className={`px-5 py-2.5 rounded-xl shadow-md transition-all flex items-center gap-2 text-xs font-bold ${calculations.hasOutOfStock || selectedItems.length === 0
              ? "bg-slate-200 dark:bg-slate-800 text-slate-400 border border-slate-300 dark:border-slate-700 cursor-not-allowed shadow-none"
              : "bg-[#461901] hover:bg-amber-950 text-amber-300 hover:text-white cursor-pointer"
              }`}
          >
            {isSubmitting ? (
              <>
                <span className="w-4 h-4 border-2 border-amber-300 border-t-transparent rounded-full animate-spin"></span>
                <span>{isEditMode ? "Updating..." : "Confirming..."}</span>
              </>
            ) : calculations.hasOutOfStock ? (
              <>
                <span>⚠️ Insufficient Stock</span>
              </>
            ) : (
              <>
                <IconCircleCheck className="w-4 h-4" />
                <span>{isEditMode ? "Update Order" : "Confirm Placement"}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── Main Two-Column Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── Left Column: Patron Info, Product Catalog & Configured Add-ons (col-span-7 / 8) ── */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-6">
          {/* Customer / Patron Information Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ECE2D2] dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#ECE2D2]/60 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400">
                  <IconUser />
                </span>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Patron Credentials &amp; Logistics
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Customer information received via {channelLabel} inquiry
                  </p>
                </div>
              </div>

              {/* Channel Pill */}
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${channelKey === "whatsapp"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : channelKey === "instagram"
                      ? "bg-pink-50 text-pink-700 border border-pink-200"
                      : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                    }`}
                >
                  {channelKey === "whatsapp" && <IconWhatsapp className="w-3.5 h-3.5" />}
                  {channelKey === "instagram" && <IconInstagram className="w-3.5 h-3.5" />}
                  {channelKey === "web" && <IconGlobe className="w-3.5 h-3.5" />}
                  {channelLabel} Order
                </span>
              </div>
            </div>

            {/* Patron Credentials Grid with Editable Input Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {/* 1. Patron Name */}
              <div className="p-3 bg-[#FDFBF7] dark:bg-slate-800/60 rounded-xl border border-[#ECE2D2] dark:border-slate-800 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Patron Name
                </span>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter Patron Name"
                  className="w-full bg-white dark:bg-slate-900 border border-[#ECE2D2] dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>

              {/* 2. Primary Phone (Phone 1) */}
              <div className="p-3 bg-[#FDFBF7] dark:bg-slate-800/60 rounded-xl border border-[#ECE2D2] dark:border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Phone Number 1
                  </span>
                  <span className="px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[9px] font-black uppercase rounded">
                    PRIMARY
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <IconPhone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <input
                    type="text"
                    value={customerPhone1}
                    onChange={(e) => setCustomerPhone1(e.target.value)}
                    placeholder="+91 00000 00000"
                    className="w-full bg-white dark:bg-slate-900 border border-[#ECE2D2] dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
              </div>

              {/* 3. Alternate Phone (Phone 2) */}
              <div className="p-3 bg-[#FDFBF7] dark:bg-slate-800/60 rounded-xl border border-[#ECE2D2] dark:border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                    Phone Number 2
                  </span>
                  <span className="text-[9.5px] text-slate-400 font-medium">Optional</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <IconPhone className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <input
                    type="text"
                    value={customerPhone2}
                    onChange={(e) => setCustomerPhone2(e.target.value)}
                    placeholder="+91 00000 00000"
                    className="w-full bg-white dark:bg-slate-900 border border-[#ECE2D2] dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* 4. Email Address */}
              <div className="p-3 bg-[#FDFBF7] dark:bg-slate-800/60 rounded-xl border border-[#ECE2D2] dark:border-slate-800 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Email Address
                </span>
                <div className="flex items-center gap-1.5">
                  <IconMail className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="patron@example.com"
                    className="w-full bg-white dark:bg-slate-900 border border-[#ECE2D2] dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>

              {/* 5. Reservation Date */}
              <div className="p-3 bg-[#FDFBF7] dark:bg-slate-800/60 rounded-xl border border-[#ECE2D2] dark:border-slate-800 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  Reservation Created
                </span>
                <p className="font-bold text-slate-900 dark:text-slate-100 text-xs flex items-center gap-1.5 py-1.5">
                  <IconCalendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{patronDetails?.date || "Today"}</span>
                </p>
              </div>

              {/* 6. PIN Code / Postal Zone */}
              <div className="p-3 bg-[#FDFBF7] dark:bg-slate-800/60 rounded-xl border border-[#ECE2D2] dark:border-slate-800 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                  PIN Code / Postal Zone
                </span>
                <div className="flex items-center gap-1.5">
                  <IconMapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <input
                    type="text"
                    value={shippingPincode}
                    onChange={(e) => setShippingPincode(e.target.value)}
                    placeholder="600001"
                    maxLength={6}
                    className="w-full bg-white dark:bg-slate-900 border border-[#ECE2D2] dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-rose-700 dark:text-rose-300 focus:outline-none focus:ring-1 focus:ring-rose-500"
                  />
                </div>
              </div>

              {/* 7. Full Shipping Address Box */}
              <div className="col-span-1 md:col-span-2 lg:col-span-3 p-3.5 bg-[#FAF7F2] dark:bg-slate-800/80 rounded-xl border border-[#ECE2D2] dark:border-slate-700 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider flex items-center gap-1.5">
                    <IconMapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Full Delivery &amp; Shipping Address</span>
                  </span>
                  <span className="text-[9.5px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 uppercase tracking-wider">
                    INSURED DISPATCH
                  </span>
                </div>
                <textarea
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  rows={2}
                  placeholder="Enter full shipping address..."
                  className="w-full font-semibold text-slate-800 dark:text-slate-100 text-xs leading-relaxed bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-[#ECE2D2]/80 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>
          </div>

          {/* ── 1. Product Catalog List with Checkboxes ── */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ECE2D2] dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#ECE2D2]/60 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400">
                  <IconShoppingBag />
                </span>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Product Inventory Catalog
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Check products to add them directly to this patron order
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 bg-[#FBF6ED] dark:bg-slate-800 px-3 py-1 rounded-lg border border-[#ECE2D2] dark:border-slate-700">
                  Selected: <strong className="text-amber-800 dark:text-amber-300">{selectedItems.length}</strong> items
                </span>
              </div>
            </div>

            {/* Catalog Search & Filters (Product Type, Category, In-Stock) */}
            <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
              <div className="flex flex-col sm:flex-row items-center gap-2.5 flex-1 min-w-0">
                {/* 1. Search Input */}
                <div className="relative flex-1 min-w-[180px] w-full sm:w-auto">
                  <input
                    type="text"
                    placeholder="Search jewellery, SKU, price..."
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-[#FDFBF7] dark:bg-slate-800 border border-[#ECE2D2] dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-[#CF8F42] transition placeholder:text-slate-400 font-medium"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <IconSearch />
                  </span>
                </div>

                {/* 2. Product Type Dropdown */}
                <div className="w-full sm:w-44 shrink-0">
                  <select
                    value={selectedProductType}
                    onChange={(e) => setSelectedProductType(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FDFBF7] dark:bg-slate-800 border border-[#ECE2D2] dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-[#CF8F42] transition cursor-pointer"
                  >
                    <option value="">All Product Types</option>
                    <option value="single">Single Product</option>
                    <option value="variable">Variation Product</option>
                  </select>
                </div>

                {/* 3. Category Dropdown */}
                <div className="w-full sm:w-44 shrink-0">
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FDFBF7] dark:bg-slate-800 border border-[#ECE2D2] dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-[#CF8F42] transition cursor-pointer"
                  >
                    <option value="">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* In-Stock Only Toggle */}
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300 select-none shrink-0 bg-[#FBF6ED]/70 dark:bg-slate-800/70 hover:bg-[#FBF6ED] px-3 py-2 rounded-xl border border-[#ECE2D2] dark:border-slate-700 transition self-start md:self-center">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-600 focus:ring-amber-500 border-slate-300 cursor-pointer accent-amber-700"
                />
                <span className="whitespace-nowrap">In-Stock Only ({channelLabel})</span>
              </label>
            </div>

            {/* Scrollable Product List with Checkboxes */}
            <div className="max-h-[340px] overflow-y-auto pr-1 border border-[#ECE2D2]/80 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 bg-[#FDFBF7]/50 dark:bg-slate-900/50">
              {filteredCatalog.length === 0 ? (
                <div className="p-8 text-center text-slate-400 space-y-1">
                  <p className="text-xs font-semibold">No products found matching your filters</p>
                  <p className="text-[11px]">Try selecting another category or clearing search filters.</p>
                </div>
              ) : (
                filteredCatalog.map((product) => {
                  const isChecked = selectedItems.some(
                    (i) =>
                      i.productId === product.id ||
                      i.parentProductId === product.id ||
                      (product.variants && product.variants.some((v: any) => v.id === i.productId))
                  );
                  const hasStock = product.channelStock > 0 || (product.variants && product.variants.some((v: any) => v.channelStock > 0));
                  const isOutOfStock = !hasStock;

                  return (
                    <div
                      key={product.id}
                      onClick={() => !isOutOfStock && handleToggleProduct(product)}
                      className={`flex items-center justify-between p-3 transition-colors select-none ${isOutOfStock
                        ? "bg-slate-50/60 dark:bg-slate-900/40 opacity-65 cursor-not-allowed"
                        : isChecked
                          ? "bg-amber-100/40 dark:bg-amber-950/30 hover:bg-amber-100/60 cursor-pointer"
                          : "hover:bg-[#FAF7F2] dark:hover:bg-slate-800/60 cursor-pointer"
                        }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Checkbox */}
                        <div className="shrink-0 flex items-center">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={isOutOfStock}
                            onChange={() => !isOutOfStock && handleToggleProduct(product)}
                            onClick={(e) => e.stopPropagation()}
                            className={`w-4 h-4 rounded border-slate-300 accent-[#461901] ${isOutOfStock ? "cursor-not-allowed" : "cursor-pointer"
                              }`}
                          />
                        </div>

                        {/* Image Thumbnail */}
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover border border-amber-200/60 bg-white shadow-xs shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-amber-100/80 border border-amber-200 flex items-center justify-center text-amber-900 font-bold text-xs shrink-0">
                            SH
                          </div>
                        )}

                        {/* Details */}
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                              {product.name}
                            </p>
                            {isChecked && (
                              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-amber-200/80 text-amber-900">
                                Selected
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
                            <span>SKU: {product.sku}</span>
                            {product.category && (
                              <span className="px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-sans font-semibold">
                                {product.category}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Stock & Price */}
                      <div className="text-right shrink-0">
                        <span className="text-xs font-black text-[#461901] dark:text-amber-300 font-mono block">
                          ₹{product.price.toLocaleString("en-IN")}
                        </span>
                        <span
                          className={`text-[10px] font-bold inline-flex items-center gap-1 ${product.channelStock > 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                            }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${product.channelStock > 0 ? "bg-emerald-500" : "bg-rose-500"
                              }`}
                          />
                          {product.channelStock > 0
                            ? `${product.channelStock} in ${channelLabel}`
                            : `Out of ${channelLabel} stock`}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ── 2. Selected Products Configuration & Dynamic Add-ons ── */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ECE2D2] dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#ECE2D2]/60 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400">
                  <IconSparkles />
                </span>
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    Configured Order Items &amp; Add-ons ({selectedItems.length})
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Adjust item quantities and add dynamic custom add-ons (stored &amp; suggested automatically)
                  </p>
                </div>
              </div>
            </div>

            {selectedItems.length === 0 ? (
              <div className="p-8 text-center bg-[#FAF7F2] dark:bg-slate-800/50 border border-dashed border-[#ECE2D2] dark:border-slate-700 rounded-2xl space-y-2">
                <div className="w-10 h-10 mx-auto rounded-full bg-amber-100/70 text-amber-800 flex items-center justify-center">
                  <IconShoppingBag />
                </div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  No Products Selected
                </h4>
                <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                  Please check the boxes next to the jewellery items in the catalog above to add them to this order.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {selectedItems.map((item, idx) => {
                  const itemCustomAddonTotal = item.addons.reduce((sum, a) => sum + (Number(a.price) || 0), 0);
                  const itemChainPrice = Number(item.chainPrice) || 0;
                  const itemAddonTotal = itemChainPrice + itemCustomAddonTotal;
                  const itemSubtotal = (item.price + itemAddonTotal) * item.qty;

                  // Find dynamic suggestions from DB for this product or global
                  const relevantSuggestions = savedAddons.filter((s) => {
                    // Match product_id or general
                    const matchProduct = s.product_id === null || s.product_id === undefined || String(s.product_id) === String(item.productId);
                    // Avoid duplicating already added add-ons by name
                    const notAlreadyAdded = !item.addons.some((a) => a.name.trim().toLowerCase() === s.name.trim().toLowerCase());
                    return matchProduct && notAlreadyAdded;
                  });

                  // Find parent product
                  const parentProduct = products.find(
                    (p) => String(p.id) === String(item.parentProductId || item.productId) || (p.variants && p.variants.some((v: any) => String(v.id) === String(item.productId)))
                  );
                  const hasVariants = Boolean(parentProduct?.variants && parentProduct.variants.length > 0);

                  return (
                    <div
                      key={item.productId}
                      className="p-4 bg-[#FAF7F2] dark:bg-slate-800/80 border border-[#ECE2D2] dark:border-slate-700/80 rounded-2xl space-y-3.5 shadow-xs transition-all hover:border-amber-400/60"
                    >
                      {/* Product Header Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#ECE2D2]/80 dark:border-slate-700/80">
                        <div className="flex items-center gap-3">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt=""
                              className="w-12 h-12 rounded-xl object-cover border border-amber-200/60 bg-white shadow-xs shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-amber-100/60 border border-amber-200/80 flex items-center justify-center text-amber-800 font-black text-sm shrink-0">
                              SH
                            </div>
                          )}
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300 bg-amber-100/90 dark:bg-amber-900/60 px-2 py-0.5 rounded border border-amber-300/60 font-mono">
                                Item #{idx + 1}
                              </span>
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                                {item.productName}
                              </h4>
                            </div>
                            <div className="flex items-center gap-3 mt-1 text-[11px]">
                              <span className="font-bold text-slate-700 dark:text-slate-300">
                                ₹{item.price.toLocaleString("en-IN")} each
                              </span>
                              <span className="text-slate-400">•</span>
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                {item.stock} in stock
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Quantity & Delete Controls */}
                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          {/* Qty Stepper */}
                          <div className="flex items-center border border-[#ECE2D2] dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-xs">
                            <button
                              type="button"
                              disabled={item.qty <= 1}
                              onClick={() => handleQtyChange(item.productId, -1)}
                              className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-amber-100/70 disabled:opacity-30 font-bold transition cursor-pointer select-none"
                            >
                              -
                            </button>
                            <span className="w-9 text-center text-xs font-black text-slate-800 dark:text-slate-100 font-mono">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              disabled={item.stock > 0 && item.qty >= item.stock}
                              onClick={() => handleQtyChange(item.productId, 1)}
                              className="w-8 h-8 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-amber-100/70 disabled:opacity-30 font-bold transition cursor-pointer select-none"
                            >
                              +
                            </button>
                          </div>

                          {/* Remove button */}
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedItems((prev) =>
                                prev.filter((i) => i.productId !== item.productId)
                              )
                            }
                            className="p-2 rounded-xl text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-transparent hover:border-rose-200 transition cursor-pointer"
                            title="Remove Product"
                          >
                            <IconTrashLines className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* ── Product Options (Color / Variant & Chain Type) ── */}
                      <div className="bg-white dark:bg-slate-900/90 rounded-xl p-3.5 border border-[#ECE2D2] dark:border-slate-700/80 space-y-3 shadow-2xs">
                        <div className="flex items-center justify-between border-b border-[#ECE2D2]/60 dark:border-slate-700/60 pb-2">
                          <div className="flex items-center gap-1.5">
                            <IconTag className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                              Product Options &amp; Attributes
                            </span>
                          </div>
                          {item.chainType && (
                            <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100/80 px-2 py-0.5 rounded-full">
                              Option: {item.chainType}
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {/* 1. Color / Variant Dropdown */}
                          <div className="space-y-1.5">
                            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                              Color {hasVariants ? "*" : ""}
                            </label>
                            {hasVariants && parentProduct ? (
                              <select
                                value={item.selectedVariantId || item.productId}
                                onChange={(e) => handleVariantSelect(item, e.target.value)}
                                className="w-full px-3 py-2 bg-[#FDFBF7] dark:bg-slate-800 border border-[#ECE2D2] dark:border-slate-700 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-[#CF8F42] transition cursor-pointer"
                              >
                                <option value="">Choose an option (Base: {parentProduct.name})</option>
                                {parentProduct.variants.map((v: any) => (
                                  <option key={v.id} value={v.id}>
                                    {v.color || v.name} — ₹{Number(v.price).toLocaleString("en-IN")} ({v.channelStock > 0 ? `${v.channelStock} in stock` : 'Out of stock'})
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <select
                                disabled
                                className="w-full px-3 py-2 bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 rounded-xl text-xs font-medium text-slate-400 cursor-not-allowed"
                              >
                                <option>Standard / Default Option</option>
                              </select>
                            )}
                          </div>

                          {/* 2. Chain Type Dropdown (WooCommerce Add-on) */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                                Chain Type *
                              </label>
                              <button
                                type="button"
                                onClick={() => handleAddNewChainOption(item.productId)}
                                className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#461901] dark:text-amber-300 bg-amber-100/80 hover:bg-amber-200/90 dark:bg-amber-950/60 dark:hover:bg-amber-900/80 px-2 py-0.5 rounded-md border border-amber-300/80 transition cursor-pointer shadow-2xs"
                                title="Add New Chain Type Option"
                              >
                                <IconPlus className="w-3 h-3" />
                                <span>Add Option</span>
                              </button>
                            </div>
                            <select
                              value={item.chainType || ""}
                              onChange={(e) => handleChainTypeChange(item.productId, e.target.value)}
                              className="w-full px-3 py-2 bg-[#FDFBF7] dark:bg-slate-800 border border-[#ECE2D2] dark:border-slate-700 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-[#CF8F42] transition cursor-pointer"
                            >
                              {chainOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Selected Chain Option Row (Display with Price, Quantity Stepper & Trash Button) */}
                        {item.chainType ? (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 bg-amber-50/70 dark:bg-slate-800 rounded-xl border border-amber-200/80 dark:border-slate-700">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black uppercase text-amber-900 dark:text-amber-300 bg-amber-200/70 dark:bg-amber-900/60 px-2 py-0.5 rounded font-mono">
                                Selected Option
                              </span>
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                {item.chainType}
                              </span>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                              {/* Option Total Price */}
                              <span className="text-xs font-mono font-black text-[#461901] dark:text-amber-300">
                                +₹{((item.chainPrice || 0) * (item.chainQty || 1)).toLocaleString("en-IN")}
                              </span>

                              {/* Option Qty Stepper [- 1 +] */}
                              <div className="flex items-center border border-[#ECE2D2] dark:border-slate-700 rounded-lg overflow-hidden bg-white dark:bg-slate-900 shadow-2xs">
                                <button
                                  type="button"
                                  disabled={(item.chainQty || 1) <= 1}
                                  onClick={() => handleChainQtyChange(item.productId, -1)}
                                  className="w-7 h-7 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-amber-100 disabled:opacity-30 font-bold text-xs transition cursor-pointer select-none"
                                >
                                  -
                                </button>
                                <span className="w-8 text-center text-xs font-black text-slate-800 dark:text-slate-100 font-mono">
                                  {item.chainQty || 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleChainQtyChange(item.productId, 1)}
                                  className="w-7 h-7 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-amber-100 font-bold text-xs transition cursor-pointer select-none"
                                >
                                  +
                                </button>
                              </div>

                              {/* Option Trash/Delete Button */}
                              <button
                                type="button"
                                onClick={() => handleChainTypeChange(item.productId, "")}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition cursor-pointer"
                                title="Remove Option"
                              >
                                <IconTrashLines className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ) : null}

                        {/* Item Total Breakdown Bar */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pt-2 border-t border-dashed border-[#ECE2D2] dark:border-slate-700 text-xs">
                          <span className="text-slate-500 font-medium">
                            Item Base (₹{item.price.toLocaleString("en-IN")} × {item.qty})
                            {item.chainPrice ? ` + Option (${item.chainType}: ₹${(item.chainPrice || 0).toLocaleString("en-IN")} × ${item.chainQty || 1})` : ''}
                          </span>
                          <div className="text-right">
                            <span className="font-mono font-black text-sm text-[#461901] dark:text-amber-300">
                              ₹{((item.price * item.qty) + ((item.chainPrice || 0) * (item.chainQty || 1))).toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── Right Column: Order Summary & Place Actions (col-span-5 / 4 - Sticky) ── */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-6 lg:sticky lg:top-24">
          {/* Order Summary Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#ECE2D2] dark:border-slate-800 p-5 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[#ECE2D2]/60 dark:border-slate-800 pb-3">
              <span className="p-2 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400">
                <IconCreditCard />
              </span>
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  Order Placement Summary
                </h3>
                <p className="text-[11px] text-slate-400">
                  Total calculation &amp; ledger reconciliation
                </p>
              </div>
            </div>

            {/* Itemized breakdown */}
            <div className="space-y-2.5">
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                Selected Products ({selectedItems.length})
              </span>

              {selectedItems.length === 0 ? (
                <p className="text-xs text-slate-400 italic py-2">
                  No products selected yet. Check items from the catalog.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
                  {selectedItems.map((item, idx) => {
                    const itemCustomAddonTotal = item.addons.reduce((sum, a) => sum + (Number(a.price) || 0), 0);
                    const itemChainTotal = (item.chainPrice || 0) * (item.chainQty || 1);
                    const itemLineTotal = (item.price * item.qty) + itemChainTotal + (itemCustomAddonTotal * item.qty);
                    const validAddons = item.addons.filter(a => a.name.trim());

                    const parentOrSelf = products.find(
                      (p) => String(p.id) === String(item.productId) || String(p.id) === String(item.parentProductId)
                    );
                    const prodImg = item.imageUrl || parentOrSelf?.image_url;

                    return (
                      <div
                        key={idx}
                        className="p-3 bg-white dark:bg-slate-800/90 rounded-xl border border-slate-200/90 dark:border-slate-700/80 space-y-2 text-xs shadow-2xs"
                      >
                        <div className="flex items-start gap-3">
                          {/* Image Thumbnail with Circular Qty Badge */}
                          <div className="relative shrink-0">
                            {prodImg ? (
                              <img
                                src={prodImg}
                                alt=""
                                className="w-12 h-12 rounded-lg object-cover border border-slate-200 bg-white shadow-2xs"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-amber-100/80 border border-amber-200 flex items-center justify-center text-amber-900 font-black text-xs">
                                SH
                              </div>
                            )}
                            <span className="absolute -top-1.5 -left-1.5 w-4.5 h-4.5 bg-slate-600 dark:bg-slate-500 text-white rounded-full flex items-center justify-center text-[10px] font-black shadow-xs">
                              {item.qty}
                            </span>
                          </div>

                          {/* Product & Options Details */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-1">
                              <p className="font-bold text-slate-900 dark:text-slate-100 text-xs leading-snug">
                                {item.productName} × {item.qty}
                              </p>
                              <span className="font-bold font-mono text-slate-900 dark:text-slate-100 text-xs shrink-0">
                                ₹{itemLineTotal.toLocaleString("en-IN")}
                              </span>
                            </div>

                            {/* WooCommerce style Chain Type line */}
                            {item.chainType && (
                              <div className="mt-1.5 text-[11px] space-y-0.5">
                                <span className="text-slate-500 text-[10.5px] block">Chain Type:</span>
                                <div className="flex items-center justify-between font-bold text-slate-900 dark:text-slate-100">
                                  <span>
                                    {item.chainType} {item.chainQty && item.chainQty > 1 ? `× ${item.chainQty}` : ""}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleChainTypeChange(item.productId, "")}
                                    className="text-slate-400 hover:text-rose-600 transition cursor-pointer text-xs"
                                    title="Remove Chain Type"
                                  >
                                    ⓧ
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Custom Add-ons if any */}
                            {validAddons.length > 0 && (
                              <div className="mt-1 text-[10.5px] text-amber-700 dark:text-amber-400 font-medium">
                                +{validAddons.length} custom add-on{validAddons.length > 1 ? "s" : ""} (+₹{(itemCustomAddonTotal * item.qty).toLocaleString("en-IN")})
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Configuration Box: Delivery Mode & Custom Discount */}
            <div className="bg-[#FDFBF7] dark:bg-slate-800/60 rounded-xl p-3.5 border border-[#ECE2D2] dark:border-slate-700/80 space-y-3">
              {/* Delivery Mode Segmented Switch */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                  <span className="uppercase tracking-wider text-[10.5px]">Delivery Mode</span>
                  <span className="font-mono text-xs">
                    {deliveryMode === "normal" ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-extrabold text-[10px] tracking-wider uppercase">
                        FREE
                      </span>
                    ) : (
                      <span className="text-amber-800 dark:text-amber-300 font-extrabold">
                        +₹{calculations.shippingFee.toLocaleString("en-IN")}
                      </span>
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100/90 dark:bg-slate-900/80 rounded-xl border border-slate-200/80 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setDeliveryMode("normal")}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      deliveryMode === "normal"
                        ? "bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-xs border border-emerald-200/60 font-extrabold"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                    }`}
                  >
                    <span>Normal Post</span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 rounded font-black uppercase">
                      FREE
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryMode("speed");
                      if (!shippingCharge) setShippingCharge(50);
                    }}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      deliveryMode === "speed"
                        ? "bg-white dark:bg-slate-800 text-[#461901] dark:text-amber-200 shadow-xs border border-amber-300/70 font-extrabold"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-700"
                    }`}
                  >
                    <span>Speed Post</span>
                    <span className="text-[9px] px-1.5 py-0.5 bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 rounded font-black uppercase">
                      CUSTOM
                    </span>
                  </button>
                </div>

                {deliveryMode === "speed" && (
                  <div className="flex items-center justify-between gap-2 pt-1 animate-fadeIn">
                    <span className="text-[11px] font-bold text-[#461901] dark:text-amber-300">
                      Speed Post Fee
                    </span>
                    <div className="relative w-32">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={shippingCharge === 0 ? "" : shippingCharge}
                        onChange={(e) => {
                          const val = e.target.value === "" ? 0 : Math.max(0, Number(e.target.value));
                          setShippingCharge(val);
                        }}
                        placeholder="50"
                        className="w-full pl-6 pr-2.5 py-1 bg-white dark:bg-slate-900 border border-[#ECE2D2] dark:border-slate-700 rounded-lg text-xs font-bold font-mono text-[#461901] dark:text-amber-200 focus:outline-none focus:border-[#C08C4D]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Custom Discount Input */}
              <div className="pt-2.5 border-t border-[#ECE2D2]/70 dark:border-slate-700/60 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
                  <span className="uppercase tracking-wider text-[10.5px]">Discount (₹)</span>
                  {calculations.discount > 0 && (
                    <span className="font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
                      -₹{calculations.discount.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>
                <div className="relative flex items-center">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={discountAmount === 0 ? "" : discountAmount}
                    onChange={(e) => {
                      const val = e.target.value === "" ? 0 : Math.max(0, Number(e.target.value));
                      setDiscountAmount(val);
                    }}
                    placeholder="Enter custom discount..."
                    className="w-full pl-6 pr-7 py-1 bg-white dark:bg-slate-900 border border-[#ECE2D2] dark:border-slate-700 rounded-lg text-xs font-bold font-mono text-[#461901] dark:text-amber-200 focus:outline-none focus:border-[#C08C4D]"
                  />
                  {discountAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => setDiscountAmount(0)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 text-xs font-bold cursor-pointer transition p-0.5"
                      title="Clear discount"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Price Calculations / Receipt Breakdown */}
            <div className="space-y-2 pt-3 border-t border-[#ECE2D2]/80 dark:border-slate-800 text-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>Subtotal ({calculations.totalQty} items)</span>
                <span className="font-bold font-mono text-slate-900 dark:text-slate-100">
                  ₹{calculations.itemsBaseTotal.toLocaleString("en-IN")}
                </span>
              </div>

              {calculations.addonsTotal > 0 && (
                <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                  <span>Total Add-ons Value</span>
                  <span className="font-bold font-mono text-amber-800 dark:text-amber-300">
                    +₹{calculations.addonsTotal.toLocaleString("en-IN")}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span>Shipping ({deliveryMode === "speed" ? "Speed Post" : "Normal Post"})</span>
                {deliveryMode === "normal" ? (
                  <span className="font-black text-emerald-600 dark:text-emerald-400 uppercase text-[10px] tracking-wider px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                    FREE
                  </span>
                ) : (
                  <span className="font-bold font-mono text-slate-900 dark:text-slate-100">
                    +₹{calculations.shippingFee.toLocaleString("en-IN")}
                  </span>
                )}
              </div>

              {calculations.discount > 0 && (
                <div className="flex items-center justify-between text-rose-600 dark:text-rose-400 font-bold">
                  <span>Applied Discount</span>
                  <span className="font-mono">-₹{calculations.discount.toLocaleString("en-IN")}</span>
                </div>
              )}

              <div className="pt-3 border-t-2 border-[#ECE2D2] dark:border-slate-700">
                <div className="flex items-baseline justify-between">
                  <div>
                    <span className="font-black text-sm text-[#461901] dark:text-amber-200 uppercase tracking-wider block">
                      Grand Total
                    </span>
                    {calculations.discount > 0 && (
                      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        Saved ₹{calculations.discount.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>
                  <span className="text-2xl font-black text-[#461901] dark:text-amber-300 font-mono tracking-tight">
                    ₹{calculations.grandTotal.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Status Selector */}
            <div className="space-y-2 pt-2 border-t border-[#ECE2D2]/60 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                Payment Status
              </label>
              <div className="grid grid-cols-2 gap-2">
                {paymentOptions.map((p: string) => {
                  const active = paymentStatus.toLowerCase() === p.toLowerCase();
                  const colorMaps: Record<string, { active: string; inactive: string }> = {
                    paid: {
                      active:
                        "bg-emerald-600 text-white border-emerald-700 shadow-sm ring-2 ring-emerald-500/30 font-black",
                      inactive:
                        "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800",
                    },
                    unpaid: {
                      active:
                        "bg-amber-600 text-white border-amber-700 shadow-sm ring-2 ring-amber-500/30 font-black",
                      inactive:
                        "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800",
                    },
                    pending: {
                      active:
                        "bg-slate-700 text-white border-slate-800 shadow-sm ring-2 ring-slate-500/30 font-black",
                      inactive:
                        "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
                    },
                    refunded: {
                      active:
                        "bg-rose-600 text-white border-rose-700 shadow-sm ring-2 ring-rose-500/30 font-black",
                      inactive:
                        "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-800",
                    },
                  };

                  const styleConfig =
                    colorMaps[p.toLowerCase()] || {
                      active: "bg-[#461901] text-white border-amber-900",
                      inactive: "bg-slate-100 text-slate-700 border-slate-200",
                    };

                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        setPaymentStatus(p);
                        if (p.toLowerCase() === "paid") {
                          const processingMatch = orderStatuses.find(
                            (s: any) =>
                              s.name?.toLowerCase() === "processing" ||
                              s.name?.toLowerCase() === "process"
                          );
                          setOrderStatus(processingMatch ? processingMatch.name : "Processing");
                        }
                      }}
                      className={`py-2 px-2 text-xs rounded-xl border text-center transition cursor-pointer select-none uppercase tracking-wider ${active ? styleConfig.active : styleConfig.inactive
                        }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Order Status Selector */}
            <div className="space-y-2 pt-2 border-t border-[#ECE2D2]/60 dark:border-slate-800">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider block">
                Order Status
              </label>
              <div className="flex flex-wrap gap-1.5">
                {orderStatusOptions.map((s: string) => {
                  const active = orderStatus.toLowerCase() === s.toLowerCase();

                  const statusColorMaps: Record<string, { active: string; inactive: string }> = {
                    pending: {
                      active:
                        "bg-slate-700 text-white border-slate-800 ring-2 ring-slate-500/20 font-black",
                      inactive:
                        "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300",
                    },
                    confirmed: {
                      active:
                        "bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-500/20 font-black",
                      inactive:
                        "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800",
                    },
                    processing: {
                      active:
                        "bg-blue-600 text-white border-blue-700 ring-2 ring-blue-500/20 font-black",
                      inactive:
                        "bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-800",
                    },
                    process: {
                      active:
                        "bg-blue-600 text-white border-blue-700 ring-2 ring-blue-500/20 font-black",
                      inactive:
                        "bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-800",
                    },
                    completed: {
                      active:
                        "bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-500/20 font-black",
                      inactive:
                        "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800",
                    },
                    packed: {
                      active:
                        "bg-purple-600 text-white border-purple-700 ring-2 ring-purple-500/20 font-black",
                      inactive:
                        "bg-purple-50 text-purple-800 border-purple-200 hover:bg-purple-100 dark:bg-purple-950/30 dark:text-purple-300 dark:border-purple-800",
                    },
                    shipped: {
                      active:
                        "bg-cyan-600 text-white border-cyan-700 ring-2 ring-cyan-500/20 font-black",
                      inactive:
                        "bg-cyan-50 text-cyan-800 border-cyan-200 hover:bg-cyan-100 dark:bg-cyan-950/30 dark:text-cyan-300 dark:border-cyan-800",
                    },
                    delivered: {
                      active:
                        "bg-teal-600 text-white border-teal-700 ring-2 ring-teal-500/20 font-black",
                      inactive:
                        "bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100 dark:bg-teal-950/30 dark:text-teal-300 dark:border-teal-800",
                    },
                    failed: {
                      active:
                        "bg-rose-600 text-white border-rose-700 ring-2 ring-rose-500/20 font-black",
                      inactive:
                        "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-800",
                    },
                    return: {
                      active:
                        "bg-amber-700 text-white border-amber-800 ring-2 ring-amber-500/20 font-black",
                      inactive:
                        "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800",
                    },
                    retrun: {
                      active:
                        "bg-amber-700 text-white border-amber-800 ring-2 ring-amber-500/20 font-black",
                      inactive:
                        "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800",
                    },
                  };

                  const styleConfig =
                    statusColorMaps[s.toLowerCase()] || {
                      active: "bg-[#461901] text-white border-amber-900",
                      inactive: "bg-slate-100 text-slate-700 border-slate-200",
                    };

                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setOrderStatus(s)}
                      className={`py-1.5 px-3 text-[11px] rounded-xl border text-center transition cursor-pointer select-none uppercase tracking-wider ${active ? styleConfig.active : styleConfig.inactive
                        }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 border-t border-[#ECE2D2]/60 dark:border-slate-800 space-y-2.5">
              {calculations.hasOutOfStock && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl text-rose-700 dark:text-rose-300 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                    <span>Cannot Place Order</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    {selectedItems.length === 0
                      ? "Please select at least 1 product from the catalog."
                      : `One or more selected items have 0 stock in ${channelLabel}. Only products with available stock can be placed.`}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={handleConfirmPlacement}
                disabled={isSubmitting || selectedItems.length === 0 || calculations.hasOutOfStock}
                className={`w-full py-3.5 px-4 rounded-xl font-black text-sm tracking-wide shadow-lg transition-all flex items-center justify-center gap-2 ${calculations.hasOutOfStock || selectedItems.length === 0
                  ? "bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border border-slate-300 dark:border-slate-700 cursor-not-allowed shadow-none"
                  : "bg-[#461901] hover:bg-amber-950 text-amber-300 hover:text-white cursor-pointer hover:shadow-xl active:scale-[0.99]"
                  }`}
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-amber-300 border-t-transparent rounded-full animate-spin"></span>
                    <span>{isEditMode ? "Updating Order..." : "Confirming Placement..."}</span>
                  </>
                ) : calculations.hasOutOfStock ? (
                  <>
                    <span>⚠️ Select In-Stock Product</span>
                  </>
                ) : (
                  <>
                    <IconCircleCheck className="w-5 h-5" />
                    <span>{isEditMode ? "Update Order" : "Confirm & Place Order"}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => navigate("/manage_order")}
                className="w-full py-2.5 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl font-bold text-xs transition cursor-pointer"
              >
                Cancel &amp; Return
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
