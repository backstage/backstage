import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-CF0-AcsJ.js";import{T as y}from"./TestRouter-dIoaafMc.js";import{P as l}from"./PluginHeader-DNXzbafP.js";import{C as p}from"./Container-ByoeEeNN.js";import{T as t}from"./Text-C0Uy_x2r.js";import{B as j}from"./BUIProvider-BKD0U2_R.js";import"./preload-helper-PPVm8Dsz.js";import"./index-4ruC6-1e.js";import"./index-D9lW9pMt.js";import"./utils-D4RJMG6x.js";import"./useObjectRef-ZjImbC00.js";import"./useCollection-_bTEs4FR.js";import"./CollectionBuilder-DUKLAZ6k.js";import"./filterDOMProps-DsT7Nngk.js";import"./openLink-B85UO-Ar.js";import"./Hidden-BlahNl2H.js";import"./keyboard-BeHf6BLn.js";import"./getMetaValue-DDMPH0pv.js";import"./FocusScope-CnXWPvgJ.js";import"./useEvent-BgD3jhnE.js";import"./useFocusRing-dmcimH-L.js";import"./I18nProvider-CmJFJXK5.js";import"./usePress-B3oob9GW.js";import"./textSelection-BeOZBMs9.js";import"./useControlledState-CnBkzvGD.js";import"./Link-CUi1Vgrp.js";import"./useLink-C1UxbzqE.js";import"./useHover-CXjPEJhp.js";import"./useLocalizedStringFormatter-o0rEkr52.js";import"./Button-DG-wkdPT.js";import"./Label-CHQuIh-q.js";import"./useLabel-C-VH0Da_.js";import"./useLabels-j2Tt06_b.js";import"./number-DfisxWep.js";import"./useButton-DobOT5jU.js";import"./Menu-CSBom3Z3.js";import"./Autocomplete-DcWY6L_N.js";import"./useLoadMoreSentinel-C4Sgsi9H.js";import"./Input-DYcndlzf.js";import"./ListBox-DSobTdyS.js";import"./SelectionIndicator-DS-SsUBy.js";import"./Separator-D1CvN6z7.js";import"./Text-DlwyDWL7.js";import"./useListState-vO3eQXtx.js";import"./Dialog-BIPiyuTa.js";import"./Heading-DMoCtFxa.js";import"./useOverlayTriggerState-DV9U9fnS.js";import"./VisuallyHidden-Ccj3oVJs.js";import"./animation-B3dAYloo.js";import"./SearchField-BOKk4Sco.js";import"./FieldError-PcCBnzsJ.js";import"./Form-qBEmwpIx.js";import"./useFormValidation-TmYy-rBX.js";import"./useTextField-Cit3z_sT.js";import"./useField-Bq0jLlmx.js";import"./useFormReset-Bx1tEZL5.js";import"./Virtualizer-C1eOjvvO.js";import"./useFilter-19KXGlU-.js";import"./getNodeText-C2lGr6ir.js";import"./BUIRoutingProvider-BYFxjjJA.js";import"./Link-j-ZHxsiX.js";import"./Tooltip-zm4cMITr.js";import"./useTooltipTriggerState-DoFVeSzS.js";import"./VisuallyHidden-DpvfWvcx.js";import"./Tabs-pTIFUkYX.js";import"./useHasTabbableChild-CTdcv3qE.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
