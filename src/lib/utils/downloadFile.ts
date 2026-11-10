/** Downloads a generated file and releases its temporary object URL after navigation starts. */
export const downloadFile = (file: File): void => {
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = file.name;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
};
