import React from "react";
import Flatpickr from "react-flatpickr";
import "flatpickr/dist/themes/material_blue.css";

interface DatepickerProps {
    value?: Date | Date[] | string;
    onChange: (date: Date | Date[] | null) => void;
    placeholder?: string;
    enableTime?: boolean;
    dateFormat?: string;
    className?: string;
    minDate?: string | Date;
    maxDate?: string | Date;
    mode?: "single" | "multiple" | "range";
    disabled?: boolean;
    disable?: ((date: Date) => boolean)[];
}

const Datepicker: React.FC<DatepickerProps> = ({
    value,
    onChange,
    placeholder = "Select date",
    enableTime = false,
    dateFormat = "Y-m-d",
    className = "",
    minDate,
    maxDate,
    mode = "single",
    disabled = false,
    disable = []
}) => {
    // Convert string value to Date object
    const getDateValue = () => {
        if (!value) return undefined; // Change null to undefined
        if (value instanceof Date) return value;
        if (typeof value === 'string') {
            const date = new Date(value);
            return isNaN(date.getTime()) ? undefined : date;
        }
        if (Array.isArray(value)) {
            return value.map(v => {
                if (v instanceof Date) return v;
                if (typeof v === 'string') {
                    const date = new Date(v);
                    return isNaN(date.getTime()) ? undefined : date;
                }
                return undefined;
            }).filter(v => v !== undefined);
        }
        return undefined;
    };

    const handleChange = (selectedDates: Date[]) => {
        if (mode === "single") {
            onChange(selectedDates.length ? selectedDates[0] : null);
        } else {
            onChange(selectedDates);
        }
    };

    return (
        <Flatpickr
            value={getDateValue()}
            options={{
                enableTime,
                dateFormat,
                minDate,
                maxDate,
                mode,
                allowInput: true,
                disable: disable,
                clickOpens: true,
                position: "auto",
            }}
            onChange={handleChange}
            className={`form-input w-full border border-gray-300 rounded px-3 py-2
                focus:border-blue-500 focus:ring-2 focus:ring-blue-200 ${className}`}
            placeholder={placeholder}
            disabled={disabled}
        />
    );
};

export default Datepicker;
