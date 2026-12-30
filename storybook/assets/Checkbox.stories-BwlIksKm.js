import{j as e,p as m}from"./iframe-C9QcaO5d.js";import{T as l}from"./TestRouter-DYm_YGeZ.js";import{C as r}from"./Checkbox-D4jb3Pkv.js";import{F as p}from"./Flex-HqmyIJ89.js";import{L as u}from"./Link-MxhQIN3v.js";import"./preload-helper-PPVm8Dsz.js";import"./index-D7fci6R7.js";import"./BUIProvider-BrQ_Ctk8.js";import"./Checkbox-D2qMwoQg.js";import"./utils-J1hCKG7X.js";import"./useObjectRef-GvX-OEme.js";import"./FieldError-CTBcPGdx.js";import"./Text-C6gSpqkf.js";import"./Hidden-Df02jfjO.js";import"./filterDOMProps-Dbv_j07o.js";import"./openLink-zq1wqsa6.js";import"./Form-CHX1tRd9.js";import"./useFormValidation-quUlGsbm.js";import"./useFocusRing-cbLXyo-J.js";import"./Label-DwXWbOYq.js";import"./useField-Ctho9lXy.js";import"./useLabel-BL9iOcGJ.js";import"./useLabels-CqidSK5T.js";import"./useToggle-2U7Srd24.js";import"./useFormReset-BYAfe3BS.js";import"./usePress-nj3VaQMO.js";import"./textSelection-teSazwNH.js";import"./getMetaValue-wVLxFFO5.js";import"./useSlot-DOeuKKih.js";import"./useToggleState-CQlEhcTm.js";import"./useControlledState-CTfKET7W.js";import"./useHover-Dg0OfThU.js";import"./VisuallyHidden-Doy_bHyz.js";import"./index-Df90B6oG.js";import"./useLink-CH3zoJnP.js";import"./getNodeText-BD5-ORfj.js";import"./BUIRoutingProvider-D1TotyDa.js";const c=m.meta({title:"Backstage UI/Checkbox",component:r}),t=c.story({args:{children:"Accept terms and conditions"}}),i=t.extend({args:{isSelected:!0}}),n=c.story({args:{children:"Select all",isIndeterminate:!0}}),s=t.extend({args:{children:e.jsxs(e.Fragment,{children:["I agree to receive future communication from Spotify. You may unsubscribe from these communications at any time. Please review our"," ",e.jsx(u,{href:"#",children:"Privacy Policy"})]})},decorators:[d=>e.jsx(l,{children:e.jsx(d,{})})]}),o=t.extend({args:{isInvalid:!0}}),a=c.story({...t.input,render:()=>e.jsxs(p,{direction:"column",gap:"2",children:[e.jsx(r,{children:"Unchecked"}),e.jsx(r,{isSelected:!0,children:"Checked"}),e.jsx(r,{isIndeterminate:!0,children:"Indeterminate"}),e.jsx(r,{isDisabled:!0,children:"Disabled"}),e.jsx(r,{isSelected:!0,isDisabled:!0,children:"Checked & Disabled"}),e.jsx(r,{isIndeterminate:!0,isDisabled:!0,children:"Indeterminate & Disabled"}),e.jsx(r,{isInvalid:!0,children:"Invalid"}),e.jsx(r,{isInvalid:!0,isSelected:!0,children:"Invalid & Checked"}),e.jsx(r,{isInvalid:!0,isIndeterminate:!0,children:"Invalid & Indeterminate"})]})});t.input.parameters={...t.input.parameters,docs:{...t.input.parameters?.docs,source:{originalSource:`meta.story({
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
