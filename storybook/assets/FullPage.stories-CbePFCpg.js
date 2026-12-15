import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-BZBObgiA.js";import{T as y}from"./TestRouter-CowlLIrB.js";import{P as l}from"./PluginHeader-BU5g_4vj.js";import{C as p}from"./Container-viDgH8Cb.js";import{T as t}from"./Text-BMP4c9FK.js";import{B as j}from"./BUIProvider-Ckpp5aJj.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BogpzMTj.js";import"./index-BMza9I0G.js";import"./utils-C1B7bEcI.js";import"./useObjectRef-DBH6oAW6.js";import"./useCollection-CQA36lk2.js";import"./useFocusRing-DsawDYzN.js";import"./Hidden-Bx8Iwlrt.js";import"./keyboard-BIa5TKPO.js";import"./getMetaValue-DLcarffs.js";import"./FocusScope-y2XBPMkJ.js";import"./useEvent-DdzNvOB2.js";import"./I18nProvider-dShRF4M4.js";import"./usePress-ImiIimTs.js";import"./textSelection-C-REC0DQ.js";import"./useControlledState-CDwW8Mx5.js";import"./Link-DC9zz14J.js";import"./useLink-zfH23-fd.js";import"./useHover-CCuEBajy.js";import"./useLocalizedStringFormatter-HOb1rXIt.js";import"./Button-WzWbdkZ-.js";import"./Label-DjVxMlQz.js";import"./useLabel-Bxw0mHd3.js";import"./useLabels-BSrgJ2w7.js";import"./number-DbrPlcyt.js";import"./useButton-CinB0lSH.js";import"./Menu-D-CdCj3q.js";import"./Autocomplete-DYvvqcA_.js";import"./useLoadMoreSentinel-DUfPX5De.js";import"./Input-DX-LHEfK.js";import"./ListBox-D01SL7wG.js";import"./SelectionIndicator-B4YwkvXN.js";import"./Text-C6PD2cjL.js";import"./useListState-L1iVCoDw.js";import"./Dialog-DcQVNErd.js";import"./Heading-DVKQymLg.js";import"./useOverlayTriggerState-DVcYvQCB.js";import"./VisuallyHidden-Ar3P-T0m.js";import"./animation-D4IYHC0x.js";import"./SearchField-BclU6ZeK.js";import"./FieldError-Dh2uc9YY.js";import"./Form-DSSo4aPR.js";import"./useFormValidation-CkLdtmJO.js";import"./useTextField-DdnD8BsQ.js";import"./useField-jH5ux3rL.js";import"./useFormReset-Dquwb-DL.js";import"./Virtualizer-CKxgicux.js";import"./useFilter-CZtMzsMz.js";import"./getNodeText-DIhCW5Sn.js";import"./BUIRoutingProvider-BWgQ8kP1.js";import"./Link-BAfrlod8.js";import"./Tooltip-DlO4e2-_.js";import"./useTooltipTriggerState-D0Xn0h01.js";import"./VisuallyHidden-CP9TkPHH.js";import"./Tabs-B14DxzM9.js";import"./useHasTabbableChild-QPoLDCYa.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
