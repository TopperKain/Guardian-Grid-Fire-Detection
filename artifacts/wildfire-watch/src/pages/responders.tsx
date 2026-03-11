import React, { useState } from "react";
import { 
  useListResponders, 
  useCreateResponder, 
  useNotifyResponder,
  useListAlerts,
  CreateResponderBodyUnitType,
  NotifyResponderBodyPriority,
  getListRespondersQueryKey,
  getListNotificationsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { RadioTower, Phone, Mail, MapPin, Send, Plus } from "lucide-react";
import { SeverityBadge } from "@/components/badges";

export default function RespondersPage() {
  const { data: responders, isLoading } = useListResponders();
  const { data: activeAlerts } = useListAlerts({ status: "active" });
  
  const createMutation = useCreateResponder();
  const notifyMutation = useNotifyResponder();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [notifyOpen, setNotifyOpen] = useState<number | null>(null);
  
  // Create state
  const [name, setName] = useState("");
  const [unitType, setUnitType] = useState<CreateResponderBodyUnitType>(CreateResponderBodyUnitType.fire_department);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [region, setRegion] = useState("");

  // Notify state
  const [selectedAlertId, setSelectedAlertId] = useState<string>("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState<NotifyResponderBodyPriority>(NotifyResponderBodyPriority.urgent);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMutation.mutateAsync({
        data: {
          name, unitType, contactPhone: phone, contactEmail: email, region,
          latitude: 39.0, longitude: -120.0
        }
      });
      toast({ title: "Responder Added", description: `${name} has been added to the registry.` });
      setCreateOpen(false);
      queryClient.invalidateQueries({ queryKey: getListRespondersQueryKey() });
      setName(""); setPhone(""); setEmail(""); setRegion("");
    } catch (err) {
      toast({ title: "Error", description: "Failed to add responder.", variant: "destructive" });
    }
  };

  const handleNotify = async (e: React.FormEvent, responderId: number) => {
    e.preventDefault();
    if (!selectedAlertId) return;
    try {
      await notifyMutation.mutateAsync({
        id: responderId,
        data: {
          alertId: parseInt(selectedAlertId),
          message,
          priority
        }
      });
      toast({ title: "Dispatch Sent", description: "Notification dispatched successfully." });
      setNotifyOpen(null);
      queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
      setMessage(""); setSelectedAlertId("");
    } catch (err) {
      toast({ title: "Error", description: "Failed to send dispatch.", variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white flex items-center gap-3">
            <RadioTower className="text-primary" />
            Responder Network
          </h1>
          <p className="text-muted-foreground mt-2">Manage units and coordinate emergency dispatch.</p>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 glow-red">
              <Plus className="w-4 h-4 mr-2" /> Add Unit
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-card sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Register Responder Unit</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Unit Name</Label>
                <Input required value={name} onChange={e => setName(e.target.value)} className="bg-background border-border" />
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={unitType} onValueChange={v => setUnitType(v as any)}>
                  <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={CreateResponderBodyUnitType.fire_department}>Fire Department</SelectItem>
                    <SelectItem value={CreateResponderBodyUnitType.emergency_services}>EMS</SelectItem>
                    <SelectItem value={CreateResponderBodyUnitType.forest_service}>Forest Service</SelectItem>
                    <SelectItem value={CreateResponderBodyUnitType.police}>Police</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input required value={phone} onChange={e => setPhone(e.target.value)} className="bg-background border-border" />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="bg-background border-border" />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Operating Region</Label>
                <Input required value={region} onChange={e => setRegion(e.target.value)} className="bg-background border-border" />
              </div>
              <Button type="submit" className="w-full bg-primary" disabled={createMutation.isPending}>
                Save Unit
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full text-center py-12 text-muted-foreground">Loading network...</div>
        ) : responders?.map(responder => (
          <Card key={responder.id} className="glass-card flex flex-col relative overflow-hidden">
            <div className={`absolute top-0 left-0 w-1 h-full ${responder.available ? 'bg-emerald-500' : 'bg-slate-600'}`} />
            <CardContent className="p-6 flex-1 flex flex-col">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-xl font-bold text-white">{responder.name}</h3>
                  <p className="text-xs text-primary uppercase font-bold tracking-wider mt-1">{responder.unitType.replace('_', ' ')}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-semibold ${responder.available ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-500/10 text-slate-400'}`}>
                  {responder.available ? "Available" : "Busy"}
                </span>
              </div>
              
              <div className="space-y-2 text-sm text-slate-300 mb-6 flex-1">
                <p className="flex items-center"><MapPin className="w-4 h-4 mr-2 text-muted-foreground" /> {responder.region}</p>
                <p className="flex items-center"><Phone className="w-4 h-4 mr-2 text-muted-foreground" /> {responder.contactPhone}</p>
                <p className="flex items-center"><Mail className="w-4 h-4 mr-2 text-muted-foreground" /> {responder.contactEmail}</p>
              </div>

              <Dialog open={notifyOpen === responder.id} onOpenChange={(open) => setNotifyOpen(open ? responder.id : null)}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full border-primary/20 hover:bg-primary/10 text-white group">
                    <Send className="w-4 h-4 mr-2 group-hover:text-primary transition-colors" /> Dispatch Order
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass-card sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Dispatch: {responder.name}</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={(e) => handleNotify(e, responder.id)} className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Target Alert</Label>
                      <Select value={selectedAlertId} onValueChange={setSelectedAlertId}>
                        <SelectTrigger className="bg-background border-border">
                          <SelectValue placeholder="Select active alert..." />
                        </SelectTrigger>
                        <SelectContent>
                          {activeAlerts?.length === 0 && <SelectItem value="none" disabled>No active alerts</SelectItem>}
                          {activeAlerts?.map(a => (
                            <SelectItem key={a.id} value={a.id.toString()}>
                              Alert #{a.id} - {a.location}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Priority Level</Label>
                      <Select value={priority} onValueChange={v => setPriority(v as any)}>
                        <SelectTrigger className="bg-background border-border"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NotifyResponderBodyPriority.normal}>Normal</SelectItem>
                          <SelectItem value={NotifyResponderBodyPriority.urgent}>Urgent</SelectItem>
                          <SelectItem value={NotifyResponderBodyPriority.emergency}>EMERGENCY</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Instructions / Message</Label>
                      <Textarea 
                        required 
                        value={message} 
                        onChange={e => setMessage(e.target.value)} 
                        placeholder="Provide approach coordinates and incident details..."
                        className="bg-background border-border min-h-[100px]" 
                      />
                    </div>
                    <Button type="submit" className="w-full bg-primary glow-red" disabled={notifyMutation.isPending || !selectedAlertId}>
                      {notifyMutation.isPending ? "Sending..." : "Transmit Dispatch"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        ))}
      </div>
    </Layout>
  );
}
