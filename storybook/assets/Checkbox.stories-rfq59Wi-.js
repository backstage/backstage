import{j as e,p as m}from"./iframe-b-099oUY.js";import{T as l}from"./TestRouter-CTIlk6Ar.js";import{C as r}from"./Checkbox-Bn5l84gT.js";import{F as p}from"./Flex-Be1LH5L6.js";import{L as u}from"./Link-WNQv6DkR.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BXF8Aip-.js";import"./BUIProvider-Z9tRFW02.js";import"./Checkbox-IhkiBZIr.js";import"./utils-BcZOjE46.js";import"./useObjectRef-_cdZxeHN.js";import"./FieldError-DVNJipvU.js";import"./Text-QDC9sxQ6.js";import"./Hidden-MtBgmG93.js";import"./filterDOMProps-BvJXCKk3.js";import"./openLink-CkS9OkJI.js";import"./Form-CzYXbleE.js";import"./useFormValidation--mOXP5q2.js";import"./useFocusRing-DbrzlkJ5.js";import"./Label-BpceP1C4.js";import"./useField-2f06Xi0H.js";import"./useLabel-CzpsDhnF.js";import"./useLabels-8WjaigwA.js";import"./useToggle-DKilK3zU.js";import"./useFormReset-B2Q247AH.js";import"./usePress-DwJdzKr6.js";import"./textSelection-f2as41uh.js";import"./getMetaValue-5TgIQIFF.js";import"./useSlot-al63hZjR.js";import"./useToggleState-CQ8Zi5GH.js";import"./useControlledState-DvSs12Vx.js";import"./useHover-BrchwSoU.js";import"./VisuallyHidden-B9M4FVL-.js";import"./index-DCxf5UiJ.js";import"./useLink-1B7kF5TU.js";import"./getNodeText-NPWBduTq.js";import"./BUIRoutingProvider-6F-VsHTe.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Accept terms and conditions'
  }
})`,...t.input.parameters?.docs?.source}}};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isSelected: true
  }
})`,...i.parameters?.docs?.source}}};n.input.parameters={...n.input.parameters,docs:{...n.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    children: 'Select all',
    isIndeterminate: true
  }
})`,...n.input.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    children: <>
        I agree to receive future communication from Spotify. You may
        unsubscribe from these communications at any time. Please review our{' '}
        <Link href="#">Privacy Policy</Link>
      </>
  },
  decorators: [Story => <TestRouter>
        <Story />
      </TestRouter>]
})`,...s.parameters?.docs?.source}}};o.parameters={...o.parameters,docs:{...o.parameters?.docs,source:{originalSource:`Default.extend({
  args: {
    isInvalid: true
  }
})`,...o.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  ...Default.input,
  render: () => <Flex direction="column" gap="2">
      <Checkbox>Unchecked</Checkbox>
      <Checkbox isSelected>Checked</Checkbox>
      <Checkbox isIndeterminate>Indeterminate</Checkbox>
      <Checkbox isDisabled>Disabled</Checkbox>
      <Checkbox isSelected isDisabled>
        Checked & Disabled
      </Checkbox>
      <Checkbox isIndeterminate isDisabled>
        Indeterminate & Disabled
      </Checkbox>
      <Checkbox isInvalid>Invalid</Checkbox>
      <Checkbox isInvalid isSelected>
        Invalid & Checked
      </Checkbox>
      <Checkbox isInvalid isIndeterminate>
        Invalid & Indeterminate
      </Checkbox>
    </Flex>
})`,...a.input.parameters?.docs?.source}}};const X=["Default","Selected","Indeterminate","WithLongText","Invalid","AllVariants"];export{a as AllVariants,t as Default,n as Indeterminate,o as Invalid,i as Selected,s as WithLongText,X as __namedExportsOrder};
