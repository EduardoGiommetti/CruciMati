# -*- coding: utf-8 -*-
# Converte in PDF i .docx passati come argomenti, aprendoli con Apache OpenOffice.
# Va eseguito con il Python incluso in OpenOffice (Python 2.7 con UNO):
#   "C:\Program Files (x86)\OpenOffice 4\program\python.exe" converti-pdf.py <cartella-pdf> <file.docx>...
import os
import subprocess
import sys
import time

PROGRAMMA = os.environ.get("OO_PROGRAM", r"C:\Program Files (x86)\OpenOffice 4\program")
sys.path.insert(0, PROGRAMMA)

import uno
from com.sun.star.beans import PropertyValue
from com.sun.star.connection import NoConnectException

PORTA = 2083


def proprieta(nome, valore):
    p = PropertyValue()
    p.Name = nome
    p.Value = valore
    return p


def avvia_office():
    # Argomenti come lista: subprocess mette le virgolette attorno a "Program Files".
    processo = subprocess.Popen([
        os.path.join(PROGRAMMA, "soffice.exe"),
        "-headless", "-invisible", "-nologo", "-norestore", "-nofirststartwizard",
        "-accept=socket,host=127.0.0.1,port=%d;urp;" % PORTA,
    ])
    locale = uno.getComponentContext()
    resolver = locale.ServiceManager.createInstanceWithContext("com.sun.star.bridge.UnoUrlResolver", locale)
    for _ in range(60):
        try:
            contesto = resolver.resolve("uno:socket,host=127.0.0.1,port=%d;urp;StarOffice.ComponentContext" % PORTA)
            return processo, contesto
        except NoConnectException:
            time.sleep(0.5)
    processo.kill()
    raise RuntimeError("OpenOffice non risponde sulla porta %d" % PORTA)


def main():
    cartella_pdf = os.path.abspath(sys.argv[1])
    if not os.path.isdir(cartella_pdf):
        os.makedirs(cartella_pdf)
    processo, contesto = avvia_office()
    desktop = contesto.ServiceManager.createInstanceWithContext("com.sun.star.frame.Desktop", contesto)
    try:
        for percorso in sys.argv[2:]:
            sorgente = uno.systemPathToFileUrl(os.path.abspath(percorso))
            nome = os.path.splitext(os.path.basename(percorso))[0] + ".pdf"
            destinazione = uno.systemPathToFileUrl(os.path.join(cartella_pdf, nome))
            doc = desktop.loadComponentFromURL(sorgente, "_blank", 0, (proprieta("Hidden", True),))
            if doc is None:
                raise RuntimeError("OpenOffice non ha aperto " + percorso)
            try:
                doc.storeToURL(destinazione, (proprieta("FilterName", "writer_pdf_Export"),))
                print(nome)
            finally:
                doc.close(True)
    finally:
        try:
            desktop.terminate()
        except Exception:
            pass
        time.sleep(1)
        if processo.poll() is None:
            processo.kill()


main()
