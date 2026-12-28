import{j as e,p as m}from"./iframe-CCmbtHkd.js";import{T as l}from"./TestRouter-bGrO34fx.js";import{C as r}from"./Checkbox-rpoFrD7-.js";import{F as p}from"./Flex-vIRvxr63.js";import{L as u}from"./Link-BKB13ORJ.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BcpZDzK2.js";import"./BUIProvider-iLynH-if.js";import"./Checkbox-kiair9jp.js";import"./utils-DXiOxQAM.js";import"./useObjectRef-ChiROROT.js";import"./FieldError-fwvbOD4s.js";import"./Text-Bz3jsYay.js";import"./Hidden-DkKRqrky.js";import"./filterDOMProps-Dtayo38N.js";import"./openLink-Df-HDoBh.js";import"./Form-BJFn3kRL.js";import"./useFormValidation-CQP2143b.js";import"./useFocusRing-DdQYL9Tw.js";import"./Label-D4hQ9kpa.js";import"./useField-DAQdefsD.js";import"./useLabel-DfRnM2A-.js";import"./useLabels-BSVd0Nkd.js";import"./useToggle-lK7F-7TS.js";import"./useFormReset-Cn2joQqv.js";import"./usePress-CsWhCoxf.js";import"./textSelection-Qgp-OgiZ.js";import"./getMetaValue-BEted3jP.js";import"./useSlot-BBEXXh6P.js";import"./useToggleState-BIqZncYP.js";import"./useControlledState-CZPpSca_.js";import"./useHover-D9bATm2k.js";import"./VisuallyHidden-CD-c7wog.js";import"./index-CK4p-q5h.js";import"./useLink-DPB6kosh.js";import"./getNodeText-D4-hmvl4.js";import"./BUIRoutingProvider-B0qGTvIH.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
