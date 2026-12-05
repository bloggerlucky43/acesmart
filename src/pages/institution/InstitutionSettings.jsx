import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Box, Flex, Text, Button, Icon, Input, Badge } from "@chakra-ui/react";
import {
  FaGraduationCap,
  FaImage,
  FaSave,
  FaUserPlus,
  FaBuilding,
  FaCloudUploadAlt,
  FaCamera,
  FaCheckCircle,
  FaClock,
  FaSignature,
  FaStamp,
  FaTrash,
} from "react-icons/fa";
import {
  getInstitutionProfileApi,
  updateInstitutionBrandingApi,
  uploadInstitutionLogoApi,
  uploadPrincipalSignatureApi,
  uploadPrincipalStampApi,
  enrollStaffApi,
  getStaffListApi,
} from "../../api-endpoint/sms/smsEndpoints";
import { toaster } from "../../components/ui/toaster";
import DashboardLayout from "../../constants/dashboardlayout";
import InstitutionPaymentAccountCard from "../../components/sms/InstitutionPaymentAccountCard";
import imageCompression from "browser-image-compression";

export default function InstitutionSettings() {
  const [form, setForm] = useState({
    name: "",
    subdomain: "",
    logoUrl: "",
    motto: "",
    address: "",
    phone: "",
    currentTerm: "First Term",
    academicSession: "2025/2026",
    resultCheckerFee: 0,
    schoolStartTime: "08:00",
    schoolClosingTime: "16:00",
    principalName: "",
    principalTitle: "Principal",
    principalSignatureUrl: "",
    principalStampUrl: "",
  });

  const [staffForm, setStaffForm] = useState({
    name: "",
    email: "",
    password: "",
    phoneNumber: "",
    designation: "Subject Teacher",
    role: "teacher",
  });

  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const logoInputRef = useRef(null);
  const [signatureUploading, setSignatureUploading] = useState(false);
  const [stampUploading, setStampUploading] = useState(false);
  const signatureInputRef = useRef(null);
  const stampInputRef = useRef(null);
  const [showSignatureModal, setShowSignatureModal] = useState(false);

  const handleSaveDrawnSignature = async (dataUrl) => {
    setSignatureUploading(true);
    try {
      const res = await uploadPrincipalSignatureApi({ signature: dataUrl });
      if (res.success) {
        setForm((prev) => ({
          ...prev,
          principalSignatureUrl: res.principalSignatureUrl || dataUrl,
        }));
        toaster.create({
          title: "Principal signature saved",
          description:
            "Your digital signature will reflect on approved report cards.",
          type: "success",
        });
        setShowSignatureModal(false);
      }
    } catch (err) {
      toaster.create({
        title: "Failed to save principal signature",
        description: err.response?.data?.message || err.message,
        type: "error",
      });
    } finally {
      setSignatureUploading(false);
    }
  };

  const handlePrincipalAsset = async (file, kind) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toaster.create({ title: "Select a PNG or JPG image", type: "warning" });
      return;
    }
    const setUploading =
      kind === "signature" ? setSignatureUploading : setStampUploading;
    setUploading(true);
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.3,
        maxWidthOrHeight: 800,
        useWebWorker: true,
      });
      const fd = new FormData();
      fd.append(kind, compressed);
      const res =
        kind === "signature"
          ? await uploadPrincipalSignatureApi(fd)
          : await uploadPrincipalStampApi(fd);
      if (res.success) {
        setForm((prev) => ({
          ...prev,
          [kind === "signature"
            ? "principalSignatureUrl"
            : "principalStampUrl"]:
            res[
              kind === "signature"
                ? "principalSignatureUrl"
                : "principalStampUrl"
            ],
        }));
        toaster.create({
          title: `Principal ${kind} saved`,
          description: "It will appear on every approved report card.",
          type: "success",
        });
      }
    } catch (err) {
      toaster.create({
        title: `Failed to upload principal ${kind}`,
        description: err.response?.data?.message || err.message,
        type: "error",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePrincipalAsset = async (kind) => {
    const setUploading =
      kind === "signature" ? setSignatureUploading : setStampUploading;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("remove", "true");
      const res =
        kind === "signature"
          ? await uploadPrincipalSignatureApi(fd)
          : await uploadPrincipalStampApi(fd);
      if (res.success) {
        setForm((prev) => ({
          ...prev,
          [kind === "signature"
            ? "principalSignatureUrl"
            : "principalStampUrl"]: "",
        }));
        toaster.create({ title: `Principal ${kind} removed`, type: "info" });
      }
    } catch (err) {
      toaster.create({
        title: `Failed to remove principal ${kind}`,
        description: err.response?.data?.message || err.message,
        type: "error",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleLogoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toaster.create({
        title: "Please select a valid image file (PNG, JPG)",
        type: "warning",
      });
      return;
    }

    setLogoUploading(true);
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 0.35,
        maxWidthOrHeight: 600,
        useWebWorker: true,
      });

      const fd = new FormData();
      fd.append("logo", compressed);
      const res = await uploadInstitutionLogoApi(fd);
      if (res.success && res.logoUrl) {
        setForm((prev) => ({ ...prev, logoUrl: res.logoUrl }));
        toaster.create({
          title: "School crest uploaded successfully!",
          description:
            "Your official school crest is now live across report cards and exam portals.",
          type: "success",
        });
      }
    } catch (err) {
      toaster.create({
        title: "Failed to upload crest",
        description: err.response?.data?.message || err.message,
        type: "error",
      });
    } finally {
      setLogoUploading(false);
    }
  };

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const [profRes, staffRes] = await Promise.all([
          getInstitutionProfileApi(),
          getStaffListApi().catch(() => ({ data: [] })),
        ]);

        if (profRes.success) {
          const d = profRes.data;
          setForm({
            name: d.name || "",
            subdomain: d.subdomain || "",
            logoUrl: d.logoUrl || "",
            motto: d.motto || "",
            address: d.address || "",
            phone: d.phone || "",
            currentTerm: d.currentTerm || "First Term",
            academicSession: d.academicSession || "2025/2026",
            resultCheckerFee: d.resultCheckerFee ?? 500,
            schoolStartTime: d.schoolStartTime || "",
            schoolClosingTime: d.schoolClosingTime || "",
            principalName: d.principalName || "",
            principalTitle: d.principalTitle || "Principal",
            principalSignatureUrl: d.principalSignatureUrl || "",
            principalStampUrl: d.principalStampUrl || "",
          });
        }

        if (staffRes.success) {
          setStaffList(staffRes.data);
        }
      } catch (err) {
        console.error("Load settings error:", err);
      }
    };
    loadProfile();
  }, []);

  const handleSaveBranding = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await updateInstitutionBrandingApi(form);
      if (res.success) {
        toaster.create({
          title: "School Branding Saved!",
          description: "Your logo and portal information have been updated.",
          type: "success",
        });
      }
    } catch (error) {
      toaster.create({
        title: error.response?.data?.message || "Failed to save settings",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEnrollStaff = async (e) => {
    e.preventDefault();
    setEnrolling(true);
    try {
      const res = await enrollStaffApi(staffForm);
      if (res.success) {
        toaster.create({
          title: "Staff Enrolled Successfully!",
          description: `Assigned Staff ID: ${res.data.staffIdNumber}`,
          type: "success",
        });
        setStaffForm({
          name: "",
          email: "",
          password: "",
          phoneNumber: "",
          designation: "Subject Teacher",
          role: "teacher",
        });
        const staffRes = await getStaffListApi();
        if (staffRes.success) setStaffList(staffRes.data);
      }
    } catch (error) {
      toaster.create({
        title: error.response?.data?.message || "Failed to enroll staff member",
        type: "error",
      });
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <DashboardLayout>
      <Box
        p={{ base: 4, md: 8 }}
        pt={{ base: "84px", md: "88px" }}
        pl={{ base: 4, lg: "260px" }}
        maxW="1100px"
        mx="auto"
      >
        <Box mb={8}>
          <Text
            fontSize="24px"
            fontWeight="900"
            color="#0F172A"
            letterSpacing="-0.5px"
          >
            Institution Profile & White-Label Branding
          </Text>
          <Text fontSize="13px" color="#64748B">
            Configure school logo, crest, contact info, and staff enrollment
            credentials
          </Text>
          <Button asChild mt={3} size="sm" variant="outline" borderColor="#C7D2FE" color="#4338CA" borderRadius="xl" fontWeight="700">
            <Link to="/institution/gate-check-in">Gate Check-In Settings</Link>
          </Button>
        </Box>

        <InstitutionPaymentAccountCard />

        <Flex direction={{ base: "column", lg: "row" }} gap={8}>
          {/* Left Form: Branding & Academic Settings */}
          <Box
            flex={1}
            bg="white"
            p={6}
            borderRadius="2xl"
            border="1px solid #E2E8F0"
          >
            <Flex align="center" gap={3} mb={5}>
              <Flex
                w="40px"
                h="40px"
                borderRadius="xl"
                bg="#EEF2FF"
                color="#4338CA"
                align="center"
                justify="center"
              >
                <Icon as={FaBuilding} boxSize={5} />
              </Flex>
              <Text fontSize="16px" fontWeight="800" color="#0F172A">
                School Identity & Logo
              </Text>
            </Flex>

            <form onSubmit={handleSaveBranding}>
              <Flex direction="column" gap={4}>
                {/* School Crest / Logo File Upload Section */}
                <Box
                  p={4}
                  borderRadius="2xl"
                  border="1.5px dashed #CBD5E1"
                  bg={form.logoUrl ? "#FAF5FF" : "#F8FAFC"}
                  transition="all 0.2s ease"
                  _hover={{ borderColor: "#7C3AED" }}
                >
                  <Flex justify="space-between" align="center" mb={2.5}>
                    <Text
                      fontSize="12px"
                      fontWeight="800"
                      color="#334155"
                      letterSpacing="0.5px"
                    >
                      OFFICIAL SCHOOL CREST / LOGO
                    </Text>
                    {form.logoUrl && (
                      <Badge
                        bg="#ECFDF5"
                        color="#059669"
                        fontSize="10px"
                        px={2}
                        py={0.5}
                        borderRadius="full"
                      >
                        <Icon as={FaCheckCircle} mr={1} /> Crest Active
                      </Badge>
                    )}
                  </Flex>

                  <Flex
                    direction={{ base: "column", sm: "row" }}
                    gap={4}
                    align="center"
                  >
                    {/* Crest Preview Box */}
                    <Box
                      w="80px"
                      h="80px"
                      borderRadius="2xl"
                      bg="white"
                      border="2px solid #E2E8F0"
                      p={1.5}
                      boxShadow="0 4px 12px rgba(0,0,0,0.04)"
                      flexShrink={0}
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                      overflow="hidden"
                    >
                      {form.logoUrl ? (
                        <img
                          src={form.logoUrl}
                          alt="School Crest"
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "contain",
                          }}
                        />
                      ) : (
                        <Flex direction="column" align="center" color="#94A3B8">
                          <Icon as={FaImage} boxSize={6} mb={0.5} />
                          <Text fontSize="9px" fontWeight="700">
                            NO CREST
                          </Text>
                        </Flex>
                      )}
                    </Box>

                    {/* Upload Actions */}
                    <Flex direction="column" flex={1} w="100%" gap={2}>
                      <Text fontSize="12px" color="#64748B">
                        Upload your school's official badge or crest. It
                        displays on student result sheets, receipts, and custom
                        portals.
                      </Text>

                      <Flex gap={2} flexWrap="wrap" align="center">
                        <input
                          type="file"
                          ref={logoInputRef}
                          accept="image/png, image/jpeg, image/jpg"
                          style={{ display: "none" }}
                          onChange={handleLogoFileChange}
                        />

                        <Button
                          size="sm"
                          bg="linear-gradient(135deg, #6A1B9A 0%, #8E24AA 100%)"
                          color="white"
                          borderRadius="xl"
                          fontSize="12px"
                          fontWeight="700"
                          px={4}
                          onClick={() => logoInputRef.current?.click()}
                          loading={logoUploading}
                          loadingText="Uploading Crest..."
                          _hover={{
                            opacity: 0.92,
                            transform: "translateY(-1px)",
                          }}
                        >
                          <Icon as={FaCloudUploadAlt} mr={1.5} boxSize={3.5} />
                          {form.logoUrl
                            ? "Replace Crest Image"
                            : "Upload School Crest"}
                        </Button>

                        {form.logoUrl && (
                          <Button
                            size="sm"
                            variant="outline"
                            borderColor="#CBD5E1"
                            fontSize="11px"
                            borderRadius="xl"
                            color="#64748B"
                            onClick={() => setForm({ ...form, logoUrl: "" })}
                          >
                            Remove
                          </Button>
                        )}
                      </Flex>
                      <Text fontSize="10px" color="#94A3B8">
                        Recommended: Transparent PNG or crisp high-resolution
                        JPG (under 5MB).
                      </Text>
                    </Flex>
                  </Flex>
                </Box>

                {/* Principal Signature & Stamp */}
                <Box
                  p={4}
                  borderRadius="2xl"
                  border="1.5px dashed #CBD5E1"
                  bg="#F8FAFC"
                >
                  <Flex align="center" gap={2} mb={3}>
                    <Icon as={FaSignature} color="#4338CA" boxSize={4} />
                    <Text
                      fontSize="12px"
                      fontWeight="800"
                      color="#334155"
                      letterSpacing="0.5px"
                    >
                      PRINCIPAL SIGNATURE & SCHOOL STAMP
                    </Text>
                  </Flex>

                  <Flex
                    gap={4}
                    direction={{ base: "column", sm: "row" }}
                    mb={3}
                  >
                    <Box flex={1}>
                      <Text
                        fontSize="11px"
                        fontWeight="700"
                        color="#334155"
                        mb={1}
                      >
                        PRINCIPAL NAME
                      </Text>
                      <Input
                        value={form.principalName}
                        onChange={(e) =>
                          setForm({ ...form, principalName: e.target.value })
                        }
                        placeholder="e.g. Dr. A. O. Bakare"
                        h="40px"
                        borderRadius="xl"
                        fontSize="13px"
                      />
                    </Box>
                    <Box flex={1}>
                      <Text
                        fontSize="11px"
                        fontWeight="700"
                        color="#334155"
                        mb={1}
                      >
                        TITLE
                      </Text>
                      <Input
                        value={form.principalTitle}
                        onChange={(e) =>
                          setForm({ ...form, principalTitle: e.target.value })
                        }
                        placeholder="Principal"
                        h="40px"
                        borderRadius="xl"
                        fontSize="13px"
                      />
                    </Box>
                  </Flex>

                  <Flex gap={4} direction={{ base: "column", sm: "row" }}>
                    {/* Signature */}
                    <Box
                      flex={1}
                      border="1px solid #E2E8F0"
                      borderRadius="xl"
                      bg="white"
                      p={3}
                    >
                      <Text
                        fontSize="11px"
                        fontWeight="800"
                        color="#334155"
                        mb={2}
                      >
                        SIGNATURE IMAGE
                      </Text>
                      <Flex align="center" gap={3}>
                        <Box
                          w="110px"
                          h="56px"
                          border="1px solid #E2E8F0"
                          borderRadius="lg"
                          bg="#F8FAFC"
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                          overflow="hidden"
                          flexShrink={0}
                        >
                          {form.principalSignatureUrl ? (
                            <img
                              src={form.principalSignatureUrl}
                              alt="Principal signature"
                              style={{
                                maxWidth: "100%",
                                maxHeight: "100%",
                                objectFit: "contain",
                              }}
                            />
                          ) : (
                            <Text
                              fontSize="10px"
                              color="#94A3B8"
                              fontWeight="700"
                            >
                              NO SIGNATURE
                            </Text>
                          )}
                        </Box>
                        <Flex direction="column" gap={2} flex={1}>
                          <input
                            type="file"
                            ref={signatureInputRef}
                            accept="image/png, image/jpeg, image/webp"
                            style={{ display: "none" }}
                            onChange={(e) =>
                              handlePrincipalAsset(
                                e.target.files?.[0],
                                "signature",
                              )
                            }
                          />
                          <Flex gap={1.5} wrap="wrap">
                            <Button
                              size="xs"
                              bg="#4338CA"
                              color="white"
                              borderRadius="lg"
                              onClick={() => setShowSignatureModal(true)}
                              loading={signatureUploading}
                              flex={1}
                            >
                              <Icon as={FaSignature} mr={1} />
                              Draw
                            </Button>
                            <Button
                              size="xs"
                              variant="outline"
                              borderColor="#CBD5E1"
                              borderRadius="lg"
                              onClick={() => signatureInputRef.current?.click()}
                              loading={signatureUploading}
                              flex={1}
                            >
                              <Icon as={FaCloudUploadAlt} mr={1} />
                              Upload
                            </Button>
                          </Flex>
                          {form.principalSignatureUrl && (
                            <Button
                              size="xs"
                              variant="outline"
                              color="#B91C1C"
                              borderColor="#FCA5A5"
                              borderRadius="lg"
                              onClick={() =>
                                handleRemovePrincipalAsset("signature")
                              }
                            >
                              <Icon as={FaTrash} mr={1} /> Remove
                            </Button>
                          )}
                        </Flex>
                      </Flex>
                      <Text fontSize="10px" color="#94A3B8" mt={2}>
                        Transparent PNG works best. A signature written on paper
                        and photographed is fine too.
                      </Text>
                    </Box>

                    {/* Stamp */}
                    <Box
                      flex={1}
                      border="1px solid #E2E8F0"
                      borderRadius="xl"
                      bg="white"
                      p={3}
                    >
                      <Text
                        fontSize="11px"
                        fontWeight="800"
                        color="#334155"
                        mb={2}
                      >
                        SCHOOL STAMP
                      </Text>
                      <Flex align="center" gap={3}>
                        <Box
                          w="72px"
                          h="72px"
                          border="1px solid #E2E8F0"
                          borderRadius="full"
                          bg="#F8FAFC"
                          display="flex"
                          alignItems="center"
                          justifyContent="center"
                          overflow="hidden"
                          flexShrink={0}
                        >
                          {form.principalStampUrl ? (
                            <img
                              src={form.principalStampUrl}
                              alt="School stamp"
                              style={{
                                maxWidth: "100%",
                                maxHeight: "100%",
                                objectFit: "contain",
                              }}
                            />
                          ) : (
                            <Icon as={FaStamp} color="#CBD5E1" boxSize={6} />
                          )}
                        </Box>
                        <Flex direction="column" gap={2} flex={1}>
                          <input
                            type="file"
                            ref={stampInputRef}
                            accept="image/png, image/jpeg, image/webp"
                            style={{ display: "none" }}
                            onChange={(e) =>
                              handlePrincipalAsset(e.target.files?.[0], "stamp")
                            }
                          />
                          <Button
                            size="xs"
                            bg="#6D28D9"
                            color="white"
                            borderRadius="lg"
                            onClick={() => stampInputRef.current?.click()}
                            loading={stampUploading}
                          >
                            <Icon as={FaCloudUploadAlt} mr={1} />
                            {form.principalStampUrl ? "Replace" : "Upload"}
                          </Button>
                          {form.principalStampUrl && (
                            <Button
                              size="xs"
                              variant="outline"
                              color="#B91C1C"
                              borderColor="#FCA5A5"
                              borderRadius="lg"
                              onClick={() =>
                                handleRemovePrincipalAsset("stamp")
                              }
                            >
                              <Icon as={FaTrash} mr={1} /> Remove
                            </Button>
                          )}
                        </Flex>
                      </Flex>
                    </Box>
                  </Flex>
                </Box>

                {/* Dedicated School Domain Card */}
                <Box
                  p={4}
                  borderRadius="xl"
                  bg="#F1F5F9"
                  border="1px solid #CBD5E1"
                >
                  <Text fontSize="12px" fontWeight="700" color="#334155" mb={1}>
                    DEDICATED SCHOOL DOMAIN
                  </Text>
                  <Flex align="center" gap={2} mb={2}>
                    <Text
                      fontSize="14px"
                      fontWeight="900"
                      color="#4338CA"
                      fontFamily="monospace"
                    >
                      https://{form.subdomain || "school"}.acesmart.site
                    </Text>
                  </Flex>
                  <Flex gap={2}>
                    <Input
                      placeholder="e.g. grace"
                      value={form.subdomain}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          subdomain: e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9-]/g, ""),
                        })
                      }
                      h="38px"
                      borderRadius="lg"
                      fontSize="13px"
                      bg="white"
                    />
                    <Button
                      size="sm"
                      h="38px"
                      variant="outline"
                      borderRadius="lg"
                      onClick={() => {
                        const url = `https://${form.subdomain || "school"}.acesmart.site`;
                        navigator.clipboard.writeText(url);
                        toaster.create({
                          title: "Copied school URL to clipboard!",
                          type: "success",
                        });
                      }}
                    >
                      Copy Link
                    </Button>
                  </Flex>
                  <Text fontSize="11px" color="#64748B" mt={1}>
                    Parents, teachers, and students can visit this custom link
                    directly.
                  </Text>
                </Box>

                <Box>
                  <Text fontSize="12px" fontWeight="700" color="#334155" mb={1}>
                    SCHOOL NAME
                  </Text>
                  <Input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    h="42px"
                    borderRadius="xl"
                    fontSize="14px"
                    fontWeight="600"
                    required
                  />
                </Box>

                <Box>
                  <Text fontSize="12px" fontWeight="700" color="#334155" mb={1}>
                    SCHOOL MOTTO
                  </Text>
                  <Input
                    value={form.motto}
                    onChange={(e) =>
                      setForm({ ...form, motto: e.target.value })
                    }
                    h="42px"
                    borderRadius="xl"
                    fontSize="13px"
                  />
                </Box>

                <Box>
                  <Text fontSize="12px" fontWeight="700" color="#334155" mb={1}>
                    CAMPUS ADDRESS
                  </Text>
                  <Input
                    value={form.address}
                    onChange={(e) =>
                      setForm({ ...form, address: e.target.value })
                    }
                    h="42px"
                    borderRadius="xl"
                    fontSize="13px"
                  />
                </Box>

                <Flex gap={4}>
                  <Box flex={1}>
                    <Text
                      fontSize="12px"
                      fontWeight="700"
                      color="#334155"
                      mb={1}
                    >
                      ACADEMIC SESSION
                    </Text>
                    <Input
                      value={form.academicSession}
                      onChange={(e) =>
                        setForm({ ...form, academicSession: e.target.value })
                      }
                      h="42px"
                      borderRadius="xl"
                      fontSize="13px"
                    />
                  </Box>
                  <Box flex={1}>
                    <Text
                      fontSize="12px"
                      fontWeight="700"
                      color="#334155"
                      mb={1}
                    >
                      ACTIVE TERM
                    </Text>
                    <select
                      value={form.currentTerm}
                      onChange={(e) =>
                        setForm({ ...form, currentTerm: e.target.value })
                      }
                      style={{
                        width: "100%",
                        height: "42px",
                        padding: "0 12px",
                        borderRadius: "12px",
                        border: "1px solid #CBD5E1",
                        fontSize: "13px",
                        fontWeight: "600",
                        background: "#F8FAFC",
                      }}
                    >
                      <option value="First Term">First Term</option>
                      <option value="Second Term">Second Term</option>
                      <option value="Third Term">Third Term</option>
                    </select>
                  </Box>
                </Flex>

                {/* Staff Attendance Window */}
                <Box
                  p={4}
                  borderRadius="xl"
                  bg="#F8FAFC"
                  border="1px solid #E2E8F0"
                >
                  <Flex align="center" gap={2} mb={1}>
                    <Icon as={FaClock} color="#4338CA" boxSize={3.5} />
                    <Text
                      fontSize="12px"
                      fontWeight="800"
                      color="#334155"
                      letterSpacing="0.5px"
                    >
                      STAFF ATTENDANCE WINDOW
                    </Text>
                  </Flex>
                  <Text fontSize="11px" color="#64748B" mb={3}>
                    Staff clock in and clock out once per day. Arrivals after
                    the start time are flagged Late; clock-outs are logged for
                    every staff member.
                  </Text>

                  <Flex gap={4} direction={{ base: "column", sm: "row" }}>
                    <Box flex={1}>
                      <Text
                        fontSize="12px"
                        fontWeight="700"
                        color="#334155"
                        mb={1}
                      >
                        SCHOOL START TIME
                      </Text>
                      <input
                        type="time"
                        value={form.schoolStartTime || ""}
                        onChange={(e) =>
                          setForm({ ...form, schoolStartTime: e.target.value })
                        }
                        style={{
                          width: "100%",
                          height: "42px",
                          padding: "0 12px",
                          borderRadius: "12px",
                          border: "1px solid #CBD5E1",
                          fontSize: "13px",
                          fontWeight: "600",
                          background: "white",
                        }}
                      />
                    </Box>
                    <Box flex={1}>
                      <Text
                        fontSize="12px"
                        fontWeight="700"
                        color="#334155"
                        mb={1}
                      >
                        SCHOOL CLOSING TIME
                      </Text>
                      <input
                        type="time"
                        value={form.schoolClosingTime || ""}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            schoolClosingTime: e.target.value,
                          })
                        }
                        style={{
                          width: "100%",
                          height: "42px",
                          padding: "0 12px",
                          borderRadius: "12px",
                          border: "1px solid #CBD5E1",
                          fontSize: "13px",
                          fontWeight: "600",
                          background: "white",
                        }}
                      />
                    </Box>
                  </Flex>

                  <Flex justify="space-between" align="center" mt={2} gap={2}>
                    <Text fontSize="11px" color="#64748B">
                      Leave the start time blank to record arrivals without a
                      Late flag.
                    </Text>
                    <Button
                      size="xs"
                      variant="outline"
                      borderRadius="lg"
                      borderColor="#CBD5E1"
                      fontSize="11px"
                      color="#64748B"
                      flexShrink={0}
                      onClick={() =>
                        setForm({
                          ...form,
                          schoolStartTime: form.schoolStartTime ? "" : "08:00",
                        })
                      }
                    >
                      {form.schoolStartTime
                        ? "Disable Late Flag"
                        : "Enable Late Flag"}
                    </Button>
                  </Flex>
                </Box>

                <Box>
                  <Text fontSize="12px" fontWeight="700" color="#334155" mb={1}>
                    RESULT CHECKER TOKEN FEE (₦)
                  </Text>
                  <Input
                    type="number"
                    value={form.resultCheckerFee}
                    min={0}
                    required
                    onChange={(e) =>
                      setForm({ ...form, resultCheckerFee: e.target.value })
                    }
                    h="42px"
                    borderRadius="xl"
                    fontSize="13px"
                    fontWeight="700"
                  />
                  <Text fontSize="11px" color="#64748B" mt={1}>
                    Set to ₦0 to make approved report cards free. A positive fee
                    requires students or parents to pay for a token. Set up and verify the
                    school's Paystack account under Online Payments &amp; Settlement before charging students.
                  </Text>
                </Box>

                <Button
                  mt={2}
                  type="submit"
                  h="44px"
                  bg="#4338CA"
                  color="white"
                  borderRadius="xl"
                  fontWeight="700"
                  loading={loading}
                >
                  <Icon as={FaSave} mr={2} boxSize={3.5} />
                  Save Changes
                </Button>
              </Flex>
            </form>
          </Box>

          {/* Right Form: Staff Enrollment */}
          <Box
            flex={1}
            bg="white"
            p={6}
            borderRadius="2xl"
            border="1px solid #E2E8F0"
          >
            <Flex align="center" gap={3} mb={5}>
              <Flex
                w="40px"
                h="40px"
                borderRadius="xl"
                bg="#ECFDF5"
                color="#10B981"
                align="center"
                justify="center"
              >
                <Icon as={FaUserPlus} boxSize={5} />
              </Flex>
              <Text fontSize="16px" fontWeight="800" color="#0F172A">
                Enroll Staff / Administrator
              </Text>
            </Flex>

            <form onSubmit={handleEnrollStaff}>
              <Flex direction="column" gap={4}>
                <Box>
                  <Text fontSize="12px" fontWeight="700" color="#334155" mb={1}>
                    STAFF FULL NAME
                  </Text>
                  <Input
                    placeholder="e.g. Mrs. Ngozi Adeleke"
                    value={staffForm.name}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, name: e.target.value })
                    }
                    h="42px"
                    borderRadius="xl"
                    fontSize="13px"
                    required
                  />
                </Box>

                <Box>
                  <Text fontSize="12px" fontWeight="700" color="#334155" mb={1}>
                    EMAIL ADDRESS
                  </Text>
                  <Input
                    type="email"
                    placeholder="teacher@school.edu"
                    value={staffForm.email}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, email: e.target.value })
                    }
                    h="42px"
                    borderRadius="xl"
                    fontSize="13px"
                    required
                  />
                </Box>

                <Box>
                  <Text fontSize="12px" fontWeight="700" color="#334155" mb={1}>
                    ACCOUNT ROLE
                  </Text>
                  <select
                    value={staffForm.role}
                    onChange={(e) => {
                      const role = e.target.value;
                      setStaffForm({
                        ...staffForm,
                        role,
                        designation:
                          role === "institution_admin"
                            ? "Co-Administrator"
                            : staffForm.designation === "Co-Administrator"
                              ? "Subject Teacher"
                              : staffForm.designation,
                      });
                    }}
                    style={{
                      width: "100%",
                      height: "42px",
                      padding: "0 12px",
                      borderRadius: "12px",
                      border: "1px solid #CBD5E1",
                      fontSize: "13px",
                      fontWeight: "600",
                      background: "#F8FAFC",
                    }}
                  >
                    <option value="teacher">Teacher</option>
                    <option value="institution_admin">
                      Institution Admin (full admin privileges)
                    </option>
                  </select>
                  <Text fontSize="11px" color="#64748B" mt={1}>
                    Institution admins share your full portal privileges for
                    this school.
                  </Text>
                </Box>

                <Box>
                  <Text fontSize="12px" fontWeight="700" color="#334155" mb={1}>
                    DESIGNATION / SUBJECT
                  </Text>
                  <Input
                    placeholder="e.g. Mathematics Teacher / Vice Principal"
                    value={staffForm.designation}
                    onChange={(e) =>
                      setStaffForm({
                        ...staffForm,
                        designation: e.target.value,
                      })
                    }
                    h="42px"
                    borderRadius="xl"
                    fontSize="13px"
                  />
                </Box>

                <Box>
                  <Text fontSize="12px" fontWeight="700" color="#334155" mb={1}>
                    LOGIN PASSWORD
                  </Text>
                  <Input
                    type="password"
                    placeholder="Initial password for teacher"
                    value={staffForm.password}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, password: e.target.value })
                    }
                    h="42px"
                    borderRadius="xl"
                    fontSize="13px"
                    required
                  />
                </Box>

                <Button
                  mt={2}
                  type="submit"
                  h="44px"
                  bg="#10B981"
                  color="white"
                  borderRadius="xl"
                  fontWeight="700"
                  loading={enrolling}
                >
                  <Icon as={FaUserPlus} mr={2} boxSize={3.5} />
                  Provision Staff Account
                </Button>
              </Flex>
            </form>

            {/* Enrolled Staff Count */}
            <Box
              mt={6}
              p={4}
              borderRadius="xl"
              bg="#F8FAFC"
              border="1px solid #E2E8F0"
            >
              <Text fontSize="13px" fontWeight="700" color="#0F172A">
                Enrolled Faculty ({staffList.length})
              </Text>
              <Text fontSize="11px" color="#64748B" mt={0.5}>
                All enrolled staff can scan the morning barcode to clock in.
              </Text>
            </Box>
          </Box>
        </Flex>
      </Box>

      {/* Signature Pad Modal for Principal / Institution Admin */}
      <SignaturePadModal
        isOpen={showSignatureModal}
        onClose={() => setShowSignatureModal(false)}
        onSave={handleSaveDrawnSignature}
        saving={signatureUploading}
        title="Principal's Digital Signature"
      />
    </DashboardLayout>
  );
}

function SignaturePadModal({
  isOpen,
  onClose,
  onSave,
  saving,
  title = "Digital Signature",
}) {
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
  }, [isOpen]);

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const startDrawing = (e) => {
    e.preventDefault();
    setIsDrawing(true);
    setHasDrawn(true);
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current.getContext("2d");
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    e.preventDefault();
    const { x, y } = getCoordinates(e);
    const ctx = canvasRef.current.getContext("2d");
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  if (!isOpen) return null;

  return (
    <Box
      position="fixed"
      top="0"
      left="0"
      right="0"
      bottom="0"
      bg="rgba(15, 23, 42, 0.65)"
      backdropFilter="blur(4px)"
      zIndex={9999}
      display="flex"
      alignItems="center"
      justifyContent="center"
      p={4}
    >
      <Box
        bg="white"
        borderRadius="24px"
        boxShadow="0 25px 50px -12px rgba(0, 0, 0, 0.25)"
        w="100%"
        maxW="500px"
        overflow="hidden"
        border="1px solid #E2E8F0"
      >
        <Flex
          p={4}
          px={5}
          borderBottom="1px solid #F1F5F9"
          justify="space-between"
          align="center"
          bg="#F8FAFC"
        >
          <Flex align="center" gap={2}>
            <Icon as={FaSignature} color="#4338CA" boxSize={4.5} />
            <Text fontSize="15px" fontWeight="800" color="#0F172A">
              {title}
            </Text>
          </Flex>
          <Button size="xs" variant="ghost" onClick={onClose}>
            ✕
          </Button>
        </Flex>

        <Box p={5}>
          <Text fontSize="12px" color="#64748B" mb={3}>
            Use your mouse, finger, or stylus to draw your official signature:
          </Text>

          <Box
            position="relative"
            border="2px dashed #CBD5E1"
            borderRadius="xl"
            bg="#FAFAFA"
            overflow="hidden"
            touchAction="none"
          >
            <canvas
              ref={canvasRef}
              width={460}
              height={180}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
              onTouchStart={startDrawing}
              onTouchMove={draw}
              onTouchEnd={stopDrawing}
              style={{
                width: "100%",
                height: "180px",
                display: "block",
                cursor: "crosshair",
              }}
            />
            {!hasDrawn && (
              <Text
                position="absolute"
                top="50%"
                left="50%"
                transform="translate(-50%, -50%)"
                fontSize="12px"
                fontWeight="600"
                color="#94A3B8"
                pointerEvents="none"
              >
                ✍️ Sign your name here
              </Text>
            )}
          </Box>

          <Flex mt={4} justify="space-between" align="center">
            <Button
              size="sm"
              variant="ghost"
              color="#64748B"
              onClick={clear}
              disabled={!hasDrawn}
            >
              Clear
            </Button>
            <Flex gap={2}>
              <Button size="sm" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                size="sm"
                bg="#4338CA"
                color="white"
                borderRadius="xl"
                fontWeight="700"
                loading={saving}
                disabled={!hasDrawn}
                onClick={() => {
                  if (!canvasRef.current) return;
                  const dataUrl = canvasRef.current.toDataURL("image/png");
                  onSave(dataUrl);
                }}
              >
                Save Signature
              </Button>
            </Flex>
          </Flex>
        </Box>
      </Box>
    </Box>
  );
}
