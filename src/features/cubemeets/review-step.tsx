import { Text, View } from "react-native";

import { Icon, type IconName } from "@/components/ui/icon";
import { ListRow } from "@/components/ui/list-row";
import { RoundButton } from "@/components/ui/round-button";
import { SectionHeading } from "@/components/ui/section-heading";
import { Stage } from "@/components/ui/stage";
import { Toolbar } from "@/components/ui/toolbar";
import { colors } from "@/theme/colors";

import { CreateStepIndicator } from "./create-step-indicator";
import { EventIcon } from "./event-icon";
import { roundCount } from "./event-plan";
import { MeetLabels } from "./kind";
import { MeetName, placeLine, StageCube } from "./live/live-header";
import { isPrivateWith, type CubemeetValues } from "./use-cubemeet-form";
import { shortWhen } from "./when-text";

// The top of the last step: the name, when, where and with whom, as people will see it.
export function ReviewStage({
  values,
  top,
  disabled,
  onBack,
  onEdit,
}: {
  values: CubemeetValues;
  // The height of the status bar.
  top: number;
  // While it is being saved.
  disabled: boolean;
  onBack: () => void;
  onEdit: () => void;
}) {
  const { dates, location, community } = values;
  const lines: { icon: IconName; text: string | null }[] = [
    { icon: "meets", text: shortWhen(dates, location) },
    { icon: location.type === "online" ? "link" : "pin", text: placeLine(location) },
    { icon: "people", text: community?.name ?? null },
  ];

  return (
    <Stage
      toolbar={
        <Toolbar
          on="stage"
          onBack={onBack}
          right={
            <RoundButton
              icon="pencil"
              kind="glass"
              label="Change details"
              disabled={disabled}
              onPress={onEdit}
            />
          }
        />
      }
      art={<StageCube top={top} />}
    >
      <View className="min-h-[190px] gap-3 px-5 pb-7 pt-[26px]">
        <MeetName name={values.name.trim()} />
        <MeetLabels kind={values.kind} isPrivate={isPrivateWith(values)} />
        {lines.map(({ icon, text }) =>
          text === null ? null : (
            <View key={icon} className="max-w-[215px] flex-row items-center gap-2">
              <Icon name={icon} size={18} color={colors.onPrimary} />
              <Text numberOfLines={2} className="type-label-control shrink text-on-primary">
                {text}
              </Text>
            </View>
          ),
        )}
      </View>
    </Stage>
  );
}

// The rest of the last step: the events and the words about it.
export function ReviewStep({
  values,
  disabled,
  onEditDetails,
  onEditEvents,
}: {
  values: CubemeetValues;
  disabled: boolean;
  onEditDetails: () => void;
  onEditEvents: () => void;
}) {
  const about = values.description.trim();
  const { events } = values;
  const pencil = (label: string, onPress: () => void) => (
    <RoundButton icon="pencil" size={44} label={label} disabled={disabled} onPress={onPress} />
  );

  return (
    <View className="gap-6 pt-1.5">
      <CreateStepIndicator current={2} />
      <View>
        <SectionHeading title="Events" right={pencil("Change events", onEditEvents)} />
        {events.length === 0 ? (
          <Text className="type-body-regular text-muted">None yet. You can add them later.</Text>
        ) : (
          events.map((event, index) => (
            <ListRow
              key={event.code}
              symbol={<EventIcon code={event.code} size={24} color={colors.primary} hidden />}
              title={event.name}
              value={roundCount(event.rounds.length)}
              last={index === events.length - 1}
            />
          ))
        )}
      </View>
      {about === "" ? null : (
        <View>
          <SectionHeading title="About" right={pencil("Change the text", onEditDetails)} />
          <Text className="type-body-regular text-neutral">{about}</Text>
        </View>
      )}
    </View>
  );
}
