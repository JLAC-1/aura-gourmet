import Swal, { SweetAlertIcon } from 'sweetalert2';

const BASE_THEME = {
  background: '#0c0a09',
  color: '#f5f5f4',
  confirmButtonColor: '#fbbf24',
  cancelButtonColor: '#292524',
  customClass: {
    popup: 'border border-stone-800 rounded-2xl shadow-2xl',
    confirmButton: 'text-stone-950 font-bold rounded-xl px-4 py-2 text-xs',
    cancelButton: 'text-stone-200 font-semibold rounded-xl px-4 py-2 text-xs',
  },
};

export async function confirmAlert(options: {
  title: string;
  text: string;
  confirmText?: string;
  cancelText?: string;
  icon?: SweetAlertIcon;
}): Promise<boolean> {
  const result = await Swal.fire({
    ...BASE_THEME,
    icon: options.icon ?? 'warning',
    title: options.title,
    text: options.text,
    showCancelButton: true,
    confirmButtonText: options.confirmText ?? 'Sí, confirmar',
    cancelButtonText: options.cancelText ?? 'Cancelar',
    reverseButtons: true,
  });

  return result.isConfirmed;
}

export async function successAlert(title: string, text?: string): Promise<void> {
  await Swal.fire({
    ...BASE_THEME,
    icon: 'success',
    title,
    text,
    confirmButtonText: 'Entendido',
    timer: 2400,
    timerProgressBar: true,
  });
}

export async function errorAlert(title: string, text?: string): Promise<void> {
  await Swal.fire({
    ...BASE_THEME,
    icon: 'error',
    title,
    text,
    confirmButtonText: 'Cerrar',
  });
}

export async function toastAlert(
  title: string,
  icon: SweetAlertIcon = 'success'
): Promise<void> {
  await Swal.fire({
    ...BASE_THEME,
    toast: true,
    position: 'top-end',
    icon,
    title,
    showConfirmButton: false,
    timer: 2800,
    timerProgressBar: true,
  });
}