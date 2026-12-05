
import React, { useEffect, useRef, useState, useCallback } from "react";
import { Html5Qrcode } from "html5-qrcode";

import {
  Camera,
  CheckCircle,
  XCircle,
  RefreshCw,
  User,
  Mail,
  CalendarDays,
  MapPin,
  Ticket,
  ShieldCheck,
  AlertTriangle,
  Upload
} from "lucide-react";

import api from "../api";
import toast from "react-hot-toast";

export default function TicketScanner() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  const scannerRef = useRef(null);
  const processingRef = useRef(false);
  const mountedRef = useRef(false);
  const cameraActionRef = useRef(false);
  const fileRef = useRef(null);

  const config = {
    fps: 10,
    qrbox: {
      width: 230,
      height: 230
    },
    aspectRatio: 1
  };

  // =====================================
  // STOP CAMERA
  // =====================================

  const stopCamera = useCallback(async () => {
    const scanner = scannerRef.current;

    if (!scanner) return;

    try {
      if (scanner.isScanning) {
        await scanner.stop();
      }
    } catch (error) {
      console.warn("Camera stop error:", error);
    }

    if (mountedRef.current) {
      setCameraReady(false);
    }
  }, []);

  // =====================================
  // VERIFY TICKET
  // =====================================

  const verifyTicket = useCallback(async (decodedText) => {
    if (processingRef.current) return;

    processingRef.current = true;

    if (mountedRef.current) {
      setLoading(true);
      setResult(null);
    }

    await stopCamera();

    try {
      const ticketCode = decodedText.trim();

      const response = await api.get(
        `/registrations/admin/verify/${encodeURIComponent(ticketCode)}`
      );

      const data = response.data;

      const isAlreadyUsed =
        data.status === "ALREADY_USED" ||
        data.code === "ALREADY_USED";

      const isValid =
        !isAlreadyUsed &&
        (data.valid === true || data.status === "VALID");

      const finalResult = {
        ...data,
        valid: isValid,
        alreadyUsed: isAlreadyUsed,
        message:
          data.message ||
          (isValid
            ? "Ticket verified successfully!"
            : isAlreadyUsed
            ? "This ticket has already been used."
            : "Invalid ticket."),
        ticket: data.ticket || null
      };

      if (mountedRef.current) {
        setResult(finalResult);
      }

      if (isValid) {
        toast.success("Valid Ticket! Entry Allowed");
      } else if (isAlreadyUsed) {
        toast.error("Ticket Already Used!");
      } else {
        toast.error(finalResult.message);
      }

    } catch (error) {
      const data = error.response?.data || {};

      const isAlreadyUsed =
        data.status === "ALREADY_USED" ||
        data.code === "ALREADY_USED";

      const finalResult = {
        ...data,
        success: false,
        valid: false,
        alreadyUsed: isAlreadyUsed,
        message:
          data.message ||
          "Ticket verification failed.",
        ticket: data.ticket || null
      };

      if (mountedRef.current) {
        setResult(finalResult);
      }

      if (isAlreadyUsed) {
        toast.error("Ticket Already Used!");
      } else {
        toast.error(finalResult.message);
      }

    } finally {
      processingRef.current = false;

      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, [stopCamera]);

  // =====================================
  // START CAMERA
  // =====================================

  const startCamera = useCallback(async () => {
    const scanner = scannerRef.current;

    if (!scanner || cameraActionRef.current) {
      return;
    }

    if (scanner.isScanning) {
      setCameraReady(true);
      return;
    }

    cameraActionRef.current = true;

    try {
      await scanner.start(
        { facingMode: "environment" },
        config,
        async (decodedText) => {
          if (
            !mountedRef.current ||
            processingRef.current
          ) {
            return;
          }

          await verifyTicket(decodedText);
        },
        () => {}
      );

      if (mountedRef.current) {
        setCameraReady(true);
      }

    } catch (error) {
      console.error("Camera Start Error:", error);

      if (mountedRef.current) {
        setCameraReady(false);
        toast.error(
          "Unable to start camera. Check camera permission."
        );
      }

    } finally {
      cameraActionRef.current = false;
    }
  }, [verifyTicket]);

  // =====================================
  // INITIALIZE CAMERA ONLY ONCE
  // =====================================

  useEffect(() => {
    mountedRef.current = true;

    const scanner = new Html5Qrcode("ticket-reader");

    scannerRef.current = scanner;

    const initialize = async () => {
      // Wait until reader element is available
      await new Promise(resolve =>
        setTimeout(resolve, 200)
      );

      if (!mountedRef.current) return;

      await startCamera();
    };

    initialize();

    return () => {
      mountedRef.current = false;

      const cleanup = async () => {
        try {
          if (scanner.isScanning) {
            await scanner.stop();
          }
        } catch (error) {
          console.warn("Scanner cleanup:", error);
        }

        try {
          scanner.clear();
        } catch (error) {
          console.warn("Scanner clear:", error);
        }

        if (scannerRef.current === scanner) {
          scannerRef.current = null;
        }
      };

      cleanup();
    };
  }, [startCamera]);

  // =====================================
  // SCAN ANOTHER TICKET
  // =====================================

  const scanAgain = async () => {
    if (loading || cameraActionRef.current) return;

    processingRef.current = false;

    setResult(null);
    setCameraReady(false);

    try {
      // Allow React to update the camera container
      await new Promise(resolve =>
        setTimeout(resolve, 300)
      );

      if (!mountedRef.current) return;

      await startCamera();

    } catch (error) {
      console.error("Restart Camera Error:", error);

      toast.error("Unable to restart camera");
    }
  };

  // =====================================
  // SCAN QR FROM IMAGE
  // =====================================

  const handleFileScan = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      event.target.value = "";
      return;
    }

    if (processingRef.current) {
      event.target.value = "";
      return;
    }

    processingRef.current = true;

    setLoading(true);
    setResult(null);

    try {
      await stopCamera();

      const scanner = scannerRef.current;

      if (!scanner) {
        throw new Error("Scanner not initialized");
      }

      const decodedText = await scanner.scanFile(file, true);

      processingRef.current = false;

      await verifyTicket(decodedText);

    } catch (error) {
      console.error("Image Scan Error:", error);

      processingRef.current = false;

      if (mountedRef.current) {
        setResult({
          success: false,
          valid: false,
          alreadyUsed: false,
          message: "QR code not found in selected image.",
          ticket: null
        });

        setLoading(false);
      }

      toast.error("QR code not found in image");

    } finally {
      event.target.value = "";
    }
  };

  // =====================================
  // TICKET DATA
  // =====================================

  const ticket = result?.ticket;

  const isAlreadyUsed =
    result?.alreadyUsed === true;

  const participantName =
    ticket?.full_name ||
    ticket?.participant_name;

  const participantEmail =
    ticket?.email ||
    ticket?.participant_email;

  const ticketStatus =
    isAlreadyUsed
      ? "Already Used"
      : ticket?.registration_status ||
        ticket?.status ||
        "Confirmed";

  // =====================================
  // UI
  // =====================================

  return (
    <div className="scanner-page">

      {/* HEADER */}

      <div className="scanner-header">

        <div>
          <span className="scanner-eyebrow">
            ADMINISTRATION
          </span>

          <h1>Ticket QR Scanner</h1>

          <p>
            Scan and verify participant tickets securely.
          </p>
        </div>

        <div className="scanner-header-icon">
          <Camera size={35} />
        </div>

      </div>

      {/* MAIN LAYOUT */}

      <div className="scanner-layout">

        <div className="scanner-main-card">

          <div className="scanner-card-heading">

            <div className="scanner-heading-icon">
              <Camera size={23} />
            </div>

            <div>
              <h2>Ticket Verification</h2>
              <p>
                Use your camera or upload a QR image.
              </p>
            </div>

          </div>

          {/* CAMERA READER
              IMPORTANT:
              This element must ALWAYS remain mounted.
          */}

          <div
            className="scanner-camera-area"
            style={{
              display: result ? "none" : "block"
            }}
          >
            <div
              id="ticket-reader"
              style={{ width: "100%" }}
            />
          </div>

          {/* CAMERA STATUS */}

          {!result && !cameraReady && !loading && (
            <p className="scanner-instructions">
              <Camera size={17} />
              Waiting for camera...
            </p>
          )}

          {!result && cameraReady && (
            <p className="scanner-instructions">
              <ShieldCheck size={17} />
              Camera active. Place QR code inside the frame.
            </p>
          )}

          {loading && (
            <div className="scanner-verifying">
              <RefreshCw
                className="scanner-spin"
                size={20}
              />
              Verifying ticket...
            </div>
          )}

          {/* IMAGE UPLOAD */}

          {!result && (
            <>
              <input
                type="file"
                accept="image/*"
                ref={fileRef}
                onChange={handleFileScan}
                style={{ display: "none" }}
              />

              <button
                className="scanner-again-btn"
                disabled={loading}
                onClick={() =>
                  fileRef.current?.click()
                }
              >
                <Upload size={18} />
                Scan QR From Image
              </button>
            </>
          )}

          {/* RESULT */}

          {result && (
            <div
              className={`verification-result ${
                result.valid
                  ? "result-valid"
                  : isAlreadyUsed
                  ? "result-used"
                  : "result-invalid"
              }`}
            >

              {result.valid ? (
                <CheckCircle
                  className="verification-icon"
                  size={55}
                />
              ) : (
                <XCircle
                  className="verification-icon"
                  size={55}
                />
              )}

              <h2>
                {result.valid
                  ? "VALID TICKET"
                  : isAlreadyUsed
                  ? "ALREADY USED"
                  : "INVALID TICKET"}
              </h2>

              <p className="verification-message">
                {result.message}
              </p>

              {/* PARTICIPANT DETAILS */}

              {ticket && (
                <div className="verified-ticket-details">

                  <div className="verified-details-heading">
                    <Ticket size={21} />
                    <h3>Participant Information</h3>
                  </div>

                  <Detail
                    icon={<User size={16} />}
                    label="Participant"
                    value={participantName}
                  />

                  <Detail
                    icon={<Mail size={16} />}
                    label="Email"
                    value={participantEmail}
                  />

                  <Detail
                    icon={<CalendarDays size={16} />}
                    label="Event"
                    value={ticket.event_title}
                  />

                  <Detail
                    icon={<MapPin size={16} />}
                    label="Venue"
                    value={ticket.venue}
                  />

                  <Detail
                    icon={<Ticket size={16} />}
                    label="Booking ID"
                    value={
                      ticket.registration_id
                        ? `EVTH-${String(
                            ticket.registration_id
                          ).padStart(6, "0")}`
                        : "Not available"
                    }
                  />

                  <Detail
                    icon={<ShieldCheck size={16} />}
                    label="Status"
                    value={ticketStatus}
                  />

                </div>
              )}

              {/* SCAN AGAIN */}

              <button
                className="scanner-again-btn"
                disabled={loading}
                onClick={scanAgain}
              >
                <RefreshCw size={18} />
                Scan Another Ticket
              </button>

            </div>
          )}

        </div>

        {/* SIDEBAR */}

        <div className="scanner-sidebar">

          <div className="scanner-info-card">

            <div className="scanner-info-icon">
              <ShieldCheck size={25} />
            </div>

            <h3>Secure Verification</h3>

            <p>
              Every ticket is checked against the EventHub
              registration database before allowing entry.
            </p>

          </div>

          <div className="scanner-steps-card">

            <h3>How to Scan?</h3>

            <div className="scanner-step">
              <span>01</span>

              <div>
                <strong>Allow Camera Access</strong>
                <p>
                  Grant browser permission to use your camera.
                </p>
              </div>
            </div>

            <div className="scanner-step">
              <span>02</span>

              <div>
                <strong>Scan QR Code</strong>
                <p>
                  Place the participant ticket inside the frame.
                </p>
              </div>
            </div>

            <div className="scanner-step">
              <span>03</span>

              <div>
                <strong>Verify Ticket</strong>
                <p>
                  Check ticket status and participant details.
                </p>
              </div>
            </div>

          </div>

          <div className="scanner-warning">
            <AlertTriangle size={19} />

            <p>
              Only allow entry after successful ticket verification.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}

// =====================================
// REUSABLE DETAIL COMPONENT
// =====================================

function Detail({ icon, label, value }) {
  return (
    <div className="verified-detail-row">

      <span>
        {icon}
        {label}
      </span>

      <strong>
        {value || "Not available"}
      </strong>

    </div>
  );
}
