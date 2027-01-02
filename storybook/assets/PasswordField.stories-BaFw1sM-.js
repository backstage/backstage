import{aE as V,r as P,aF as q,j as e,p as N}from"./iframe-BNlXRYEK.js";import{d as E}from"./useObjectRef-DbuQ1aef.js";import{$ as T}from"./Button-DL57RqGj.js";import{$ as k}from"./Input-C-FT9x8q.js";import{$ as C}from"./TextField-C5w3gsnL.js";import{h as A,H as B,O as v}from"./index-CTeXAkpX.js";import{F as j}from"./FieldLabel-CJUY64hn.js";import{F as O}from"./FieldError-Dd8XP4oh.js";import{$ as H}from"./Form-Bm-satSB.js";import{F as U}from"./Flex-_T2H1Ivz.js";import"./preload-helper-PPVm8Dsz.js";import"./utils-BOTVp6ol.js";import"./Label-BNXZUxdo.js";import"./Hidden-35ClmOsw.js";import"./filterDOMProps-B5pX-HQm.js";import"./openLink-AYZy-tfI.js";import"./useLabel-Bi-1mg_K.js";import"./useLabels-D8N7RPXj.js";import"./number-CsVmoC8s.js";import"./I18nProvider-LLVvPA--.js";import"./useButton-BKYZAGsZ.js";import"./usePress-BTvEK9jY.js";import"./textSelection-FgOZP2xL.js";import"./getMetaValue-gTVstFQa.js";import"./useFocusRing-B4X02W1m.js";import"./useHover-BSW-c3fk.js";import"./FieldError-CCuDrX4O.js";import"./Text-Dy6h6amc.js";import"./Autocomplete-D8VMgQFV.js";import"./keyboard-oAumqpxk.js";import"./useEvent-2-avWBCx.js";import"./useLocalizedStringFormatter-DwZD-6hy.js";import"./useControlledState-J0ffX50J.js";import"./useTextField-DOrpxycl.js";import"./useField-Cxc0kSbm.js";import"./useFormReset-Bo6PL0u5.js";import"./useFormValidation-BrMqOWF3.js";const X={"bui-PasswordField":"_bui-PasswordField_ip954_20","bui-PasswordFieldInput":"_bui-PasswordFieldInput_ip954_27","bui-PasswordFieldInputWrapper":"_bui-PasswordFieldInputWrapper_ip954_40","bui-PasswordFieldIcon":"_bui-PasswordFieldIcon_ip954_67","bui-PasswordFieldVisibility":"_bui-PasswordFieldVisibility_ip954_129"},Y=V()({styles:X,classNames:{root:"bui-PasswordField",inputWrapper:"bui-PasswordFieldInputWrapper",input:"bui-PasswordFieldInput",inputIcon:"bui-PasswordFieldIcon",inputVisibility:"bui-PasswordFieldVisibility"},bg:"consumer",propDefs:{size:{dataAttribute:!0,default:"small"},className:{},icon:{},placeholder:{},label:{},description:{},secondaryLabel:{}}}),t=P.forwardRef((r,D)=>{const{ownProps:I,restProps:o,dataAttributes:d}=q(Y,r),{classes:n,label:w,icon:h,secondaryLabel:S,placeholder:W,description:_}=I;P.useEffect(()=>{!w&&!o["aria-label"]&&!o["aria-labelledby"]&&console.warn("PasswordField requires either a visible label, aria-label, or aria-labelledby for accessibility")},[w,o["aria-label"],o["aria-labelledby"]]);const $=S||(o.isRequired?"Required":null),[p,z]=P.useState(!1),L=E(o.id);return e.jsxs(C,{className:n.root,...d,type:"password",...o,id:L,ref:D,children:[e.jsx(j,{label:w,secondaryLabel:$,description:_,descriptionSlot:"description"}),e.jsxs("div",{className:n.inputWrapper,"data-size":d["data-size"],children:[h&&e.jsx("div",{className:n.inputIcon,"data-size":d["data-size"],"aria-hidden":"true",children:h}),e.jsx(k,{className:n.input,...h&&{"data-icon":!0},placeholder:W,type:p?"text":"password"}),e.jsx(T,{"data-size":d["data-size"],"data-variant":"tertiary","aria-label":p?"Hide value":"Show value","aria-controls":L,"aria-expanded":p,onPress:()=>z(R=>!R),className:n.inputVisibility,children:p?e.jsx(A,{}):e.jsx(B,{})})]}),e.jsx(O,{})]})});t.displayName="PasswordField";t.__docgenInfo={description:`A text input for password entry with a toggleable visibility button, integrated label, and inline error display.

@public`,methods:[],displayName:"PasswordField",props:{size:{required:!1,tsType:{name:"union",raw:"'small' | 'medium' | Partial<Record<Breakpoint, 'small' | 'medium'>>",elements:[{name:"literal",value:"'small'"},{name:"literal",value:"'medium'"},{name:"Partial",elements:[{name:"Record",elements:[{name:"union",raw:"'initial' | 'xs' | 'sm' | 'md' | 'lg' | 'xl'",elements:[{name:"literal",value:"'initial'"},{name:"literal",value:"'xs'"},{name:"literal",value:"'sm'"},{name:"literal",value:"'md'"},{name:"literal",value:"'lg'"},{name:"literal",value:"'xl'"}]},{name:"union",raw:"'small' | 'medium'",elements:[{name:"literal",value:"'small'"},{name:"literal",value:"'medium'"}]}],raw:"Record<Breakpoint, 'small' | 'medium'>"}],raw:"Partial<Record<Breakpoint, 'small' | 'medium'>>"}]},description:`The size of the password field
@defaultValue 'medium'`},className:{required:!1,tsType:{name:"string"},description:""},icon:{required:!1,tsType:{name:"ReactNode"},description:"An icon to render before the input"},placeholder:{required:!1,tsType:{name:"string"},description:"Text to display in the input when it has no value"},label:{required:!1,tsType:{name:"FieldLabelProps['label']",raw:"FieldLabelProps['label']"},description:""},description:{required:!1,tsType:{name:"FieldLabelProps['description']",raw:"FieldLabelProps['description']"},description:""},secondaryLabel:{required:!1,tsType:{name:"FieldLabelProps['secondaryLabel']",raw:"FieldLabelProps['secondaryLabel']"},description:""}},composes:["Omit"]};const a=N.meta({title:"Backstage UI/PasswordField",component:t,argTypes:{isRequired:{control:"boolean"},icon:{control:"object"}}}),s=a.story({args:{name:"secret",placeholder:"Enter a secret",style:{maxWidth:"300px"}}}),u=a.story({args:{...s.input.args},render:r=>e.jsxs(U,{direction:"row",gap:"4",style:{width:"100%",maxWidth:"600px"},children:[e.jsx(t,{...r,size:"small",icon:e.jsx(v,{})}),e.jsx(t,{...r,size:"medium",icon:e.jsx(v,{})})]})}),m=a.story({args:{...s.input.args,defaultValue:"https://example.com"}}),i=a.story({args:{...s.input.args,label:"Label"}}),c=a.story({args:{...i.input.args,description:"Description"}}),b=a.story({args:{...i.input.args,isRequired:!0}}),g=a.story({args:{...s.input.args,isDisabled:!0}}),l=a.story({args:{...s.input.args},render:r=>e.jsx(t,{...r,size:"small",icon:e.jsx(v,{})})}),f=l.extend({args:{isDisabled:!0}}),y=a.story({args:{...i.input.args},render:r=>e.jsx(H,{validationErrors:{secret:"Invalid secret"},children:e.jsx(t,{...r})})}),x=a.story({args:{...i.input.args,validate:r=>r==="admin"?"Nice try!":null}}),F=a.story({render:()=>e.jsxs(e.Fragment,{children:[e.jsx(j,{htmlFor:"custom-field",id:"custom-field-label",label:"Custom Field"}),e.jsx(t,{id:"custom-field","aria-labelledby":"custom-field-label",name:"custom-field",defaultValue:"Custom Field"})]})});s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    name: 'secret',
    placeholder: 'Enter a secret',
    style: {
      maxWidth: '300px'
    }
  }
})`,...s.input.parameters?.docs?.source}}};u.input.parameters={...u.input.parameters,docs:{...u.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args
  },
  render: args => <Flex direction="row" gap="4" style={{
    width: '100%',
    maxWidth: '600px'
  }}>
      <PasswordField {...args} size="small" icon={<RiSparklingLine />} />
      <PasswordField {...args} size="medium" icon={<RiSparklingLine />} />
    </Flex>
})`,...u.input.parameters?.docs?.source}}};m.input.parameters={...m.input.parameters,docs:{...m.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args,
    defaultValue: 'https://example.com'
  }
})`,...m.input.parameters?.docs?.source}}};i.input.parameters={...i.input.parameters,docs:{...i.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args,
    label: 'Label'
  }
})`,...i.input.parameters?.docs?.source}}};c.input.parameters={...c.input.parameters,docs:{...c.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...WithLabel.input.args,
    description: 'Description'
  }
})`,...c.input.parameters?.docs?.source}}};b.input.parameters={...b.input.parameters,docs:{...b.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...WithLabel.input.args,
    isRequired: true
  }
})`,...b.input.parameters?.docs?.source}}};g.input.parameters={...g.input.parameters,docs:{...g.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args,
    isDisabled: true
  }
})`,...g.input.parameters?.docs?.source}}};l.input.parameters={...l.input.parameters,docs:{...l.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...Default.input.args
  },
  render: args => <PasswordField {...args} size="small" icon={<RiSparklingLine />} />
})`,...l.input.parameters?.docs?.source}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`WithIcon.extend({
  args: {
    isDisabled: true
  }
})`,...f.parameters?.docs?.source}}};y.input.parameters={...y.input.parameters,docs:{...y.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...WithLabel.input.args
  },
  render: args => <Form validationErrors={{
    secret: 'Invalid secret'
  }}>
      <PasswordField {...args} />
    </Form>
})`,...y.input.parameters?.docs?.source}}};x.input.parameters={...x.input.parameters,docs:{...x.input.parameters?.docs,source:{originalSource:`meta.story({
  args: {
    ...WithLabel.input.args,
    validate: value => value === 'admin' ? 'Nice try!' : null
  }
})`,...x.input.parameters?.docs?.source}}};F.input.parameters={...F.input.parameters,docs:{...F.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <>
      <FieldLabel htmlFor="custom-field" id="custom-field-label" label="Custom Field" />
      <PasswordField id="custom-field" aria-labelledby="custom-field-label" name="custom-field" defaultValue="Custom Field" />
    </>
})`,...F.input.parameters?.docs?.source}}};const $e=["Default","Sizes","DefaultValue","WithLabel","WithDescription","Required","Disabled","WithIcon","DisabledWithIcon","ShowError","Validation","CustomField"];export{F as CustomField,s as Default,m as DefaultValue,g as Disabled,f as DisabledWithIcon,b as Required,y as ShowError,u as Sizes,x as Validation,c as WithDescription,l as WithIcon,i as WithLabel,$e as __namedExportsOrder};
